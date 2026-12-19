import { amountBand, deriveEvidence, deviceRisk, payerStats } from './scoring';
import { signPayload } from './signing';
import { ApiError, type ApiClient, type ConnStatus, type HoldBrief, type LiveEvent, type PaymentRecord } from './types';

const list = <T,>(x: unknown): T[] => (Array.isArray(x) ? x : ((x as { items?: T[]; data?: T[] })?.items ?? (x as { data?: T[] })?.data ?? [])) as T[];

const toBrief = (p: PaymentRecord): HoldBrief => ({
  holdId: p.hold!.holdId, paymentId: p.paymentId, requesterName: p.hold!.requesterName, amountBand: p.amountBand,
  payeeNovelty: p.payeeNovelty ?? 'FIRST_SEEN', evidence: p.evidence, flags: p.flags, createdAt: p.hold!.createdAt,
  expiresAt: p.hold!.expiresAt, resolution: p.hold!.resolution,
});

export function realAdapter(base: string): ApiClient {
  const root = base.replace(/\/$/, '');
  let token: string | null = null;

  async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(root + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('NETWORK', 'Bank server unreachable');
    }
    if (res.status === 429) throw new ApiError('RATE_LIMITED', 'Too many requests', Number(res.headers.get('Retry-After') ?? 60));
    if (res.status === 401 || res.status === 403) throw new ApiError('UNAUTHORIZED', 'Not allowed');
    if (res.status === 404) throw new ApiError('NOT_FOUND', 'Not found');
    if (!res.ok) throw new ApiError('BAD_REQUEST', await res.text());
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }
  const get = <T,>(p: string) => req<T>('GET', p);
  const post = <T,>(p: string, b: unknown = {}) => req<T>('POST', p, b);
  const payments = async (qs = '') => list<PaymentRecord>(await get(`/v1/payments${qs}`));

  return {
    mode: 'real',
    setToken(t) { token = t; },
    login: (username, password) => post('/v1/auth/login', { username, password }),
    async health() {
      const t = performance.now();
      const h = await get<{ ok?: boolean; db?: string; version?: string }>('/health');
      return { ok: h?.ok ?? true, db: h?.db ?? 'unknown', version: h?.version ?? '', latencyMs: Math.round(performance.now() - t) };
    },
    async listPayments(q = {}) {
      const qs = new URLSearchParams({ outcome: q.outcome ?? '', status: q.status ?? '' }).toString();
      const all = await payments(`?${qs}`);
      return q.deviceId ? all.filter((p) => p.deviceId === q.deviceId) : all;
    },
    getPayment: (id) => get(`/v1/payments/${id}`),
    async createPayment(d) {
      const history = await payments();
      const stats = payerStats(history, d.deviceId);
      const novelty = stats.noveltyOf(d.payeeVpa);
      const evidence = deriveEvidence(d.context, { novelty, amountPaise: d.amountPaise, usualMaxPaise: stats.usualMaxPaise, thresholdSec: d.longCallThresholdSec, recognise: d.recogniseContacts });
      const signed = await signPayload({
        deviceId: d.deviceId, payeeVpa: d.payeeVpa, payeeName: d.payeeName, amountPaise: d.amountPaise,
        amountBand: amountBand(d.amountPaise), evidence, sessionRisk: deviceRisk(evidence, d.modelOn), payeeNovelty: novelty,
      });
      return post('/v1/payments', signed);
    },
    confirmPayment: async (id) => post(`/v1/payments/${id}/confirm`, await signPayload({ paymentId: id })),
    cancelPayment: (id) => post(`/v1/payments/${id}/cancel`),
    resolveHold: async (holdId, decision, opts = {}) => post(`/v1/holds/${holdId}/resolve`, await signPayload({ holdId, decision, report: !!opts.report })),
    async pendingHolds() { return (await payments('?status=AWAITING_CONTACT')).filter((p) => p.hold).map(toBrief); },
    async getHold(holdId) {
      const p = (await payments()).find((x) => x.hold?.holdId === holdId);
      if (!p) throw new ApiError('NOT_FOUND', 'Hold not found');
      return toBrief(p);
    },
    async contactDecisions() {
      return (await payments()).filter((p) => p.hold?.resolution).map((p) => ({
        holdId: p.hold!.holdId, paymentId: p.paymentId, amountBand: p.amountBand, resolution: p.hold!.resolution!,
        reported: (p.flags ?? []).includes('PAYEE_REPORTED'), at: p.updatedAt, evidence: p.evidence, flags: p.flags ?? [],
      }));
    },
    setContactLimit: async (limitPaise) => post('/v1/contacts/limit', await signPayload({ limitPaise })),
    getContacts: async () => list(await get('/v1/contacts')),
    report: (input) => post('/v1/reports', input),
    scamlist: async () => list(await get('/v1/scamlist')),
    clearScam: (payeeVpa) => post('/v1/admin/scamlist/clear', { payeeVpa }),
    devices: async () => list(await get('/v1/devices')),
    keys: async () => list(await get('/v1/keys')),
    revokeKey: (keyId) => post(`/v1/admin/keys/${keyId}/revoke`),
    rotateKey: (deviceId) => post('/v1/keys/rotate', { deviceId }),
    issueInvite: (kind) => post('/v1/admin/invites', { kind }),
    audit: async () => list(await get('/v1/audit')),
    verifyAudit: () => get('/v1/audit/verify'),
    signCheckpoint: () => post('/v1/audit/checkpoint'),
    wire: async () => list(await get('/v1/requests')),
    metrics: () => get('/v1/metrics'),
    subscribe(cb, onStatus) {
      let es: EventSource | null = null;
      let closed = false;
      let retry: ReturnType<typeof setTimeout>;
      const status = (s: ConnStatus) => onStatus?.(s);
      const open = async () => {
        status('connecting');
        try {
          const { ticket } = await post<{ ticket: string }>('/v1/events/ticket');
          if (closed) return;
          es = new EventSource(`${root}/v1/events?ticket=${encodeURIComponent(ticket)}`);
          es.onopen = () => status('live');
          es.onmessage = (m) => { try { cb(JSON.parse(m.data) as LiveEvent); } catch { /* ignore malformed */ } };
          es.onerror = () => { es?.close(); status('reconnecting'); if (!closed) retry = setTimeout(open, 2000); };
        } catch {
          status('reconnecting');
          if (!closed) retry = setTimeout(open, 2000);
        }
      };
      open();
      return () => { closed = true; clearTimeout(retry); es?.close(); };
    },
  };
}
