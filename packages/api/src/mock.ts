import { sha256 } from './sha256';
import { amountBand, decide, deriveEvidence, deviceRisk, payerStats } from './scoring';
import { ASHA_DEVICE, ASHA_KEY, COOLING_PAYEE, DEMO_SERVER, PAYEES, RAVI_DEVICE, RAVI_KEY, SCAM_PAYEE, SEED_IDS } from './fixtures';
import {
  ApiError,
  type ApiClient, type AuditRow, type AuditVerify, type Contact, type ConnStatus, type Device, type Flag, type HoldBrief,
  type KeyInfo, type LiveEvent, type Novelty, type PaymentRecord, type Resolution, type Scenario, type ScamListEntry, type WireEntry,
} from './types';

const KEY = 'viraam.mock.v1';
const DAY = 86_400_000;
const HOLD_MS = 120_000;
const COOL_MS = 15_000;

interface MockState {
  payments: PaymentRecord[]; scamlist: ScamListEntry[]; devices: Device[]; contacts: Contact[]; keys: KeyInfo[];
  audit: AuditRow[]; checkpoints: { seq: number; sig: string }[]; wire: WireEntry[]; rateLimited: number; recent: number[];
  flags: { tamperNext: boolean; offline: boolean }; reported: Record<string, boolean>;
}

const now = () => Date.now();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
const uid = (p: string) => `${p}_${hex(10)}`;
const ymd = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
};
const txnId = (t: number) => `sbx_${ymd(t)}_${hex(10)}`;
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code4 = () => Array.from({ length: 4 }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

let S: MockState;

function empty(): MockState {
  return { payments: [], scamlist: [], devices: [], contacts: [], keys: [], audit: [], checkpoints: [], wire: [], rateLimited: 2, recent: [], flags: { tamperNext: false, offline: false }, reported: {} };
}

function auditAdd(actor: string, action: string, subject: string, details: string, at = now()) {
  const prev = S.audit[S.audit.length - 1];
  const body = { seq: (prev?.seq ?? 0) + 1, at, actor, action, subject, details, prevHash: prev?.hash ?? '0'.repeat(64) };
  S.audit.push({ ...body, hash: sha256(JSON.stringify(body)) });
}

function wireAdd(method: string, path: string, status: number, body: unknown, at = now()) {
  S.wire.unshift({ id: uid('req'), at, method, path, status, body, privacyOk: true });
  S.wire = S.wire.slice(0, 150);
}

const contactFor = (deviceId: string | null) => S.contacts.find((c) => c.protectsDeviceId === deviceId);
const ownerOf = (deviceId: string | null) => S.devices.find((d) => d.deviceId === deviceId)?.ownerName ?? 'Asha';

interface MakeInput {
  deviceId: string | null; payeeName: string; payeeVpa: string; amountPaise: number; evidence: string[];
  sessionRisk: number | null; novelty: Novelty | null; at?: number; reject?: 'signature' | 'replay'; unattested?: boolean;
  paymentId?: string; holdId?: string;
}

function makePayment(i: MakeInput): PaymentRecord {
  const at = i.at ?? now();
  const device = S.devices.find((d) => d.deviceId === i.deviceId);
  const checks = { schema: true, keyKnown: true, signature: i.reject !== 'signature', fresh: true, binding: true, nonceUnused: i.reject !== 'replay' };
  const base: PaymentRecord = {
    paymentId: i.paymentId ?? uid('pay'), deviceId: i.deviceId, payeeName: i.payeeName, payeeVpa: i.payeeVpa, amountPaise: i.amountPaise,
    amountBand: amountBand(i.amountPaise), evidence: i.evidence, sessionRisk: i.sessionRisk, payeeNovelty: i.novelty, checks,
    keyStorage: 'TEE', keyId: device?.keyId, createdAt: at, updatedAt: at, latencyMs: 38 + Math.round(Math.random() * 38),
    status: 'SETTLED', outcome: 'ALLOW', matchedRule: null, flags: [], statusDetail: '',
  };
  if (i.unattested)
    return { ...base, outcome: 'UNATTESTED', checks: null, keyStorage: undefined, keyId: undefined, rail: { sandboxTxnId: txnId(at) }, statusDetail: 'No VIRAAM attestation. Sent without checks.' };
  if (i.reject)
    return { ...base, outcome: 'REJECTED', status: 'REJECTED', statusDetail: i.reject === 'signature' ? 'Signature did not verify. Nothing was sent.' : 'Nonce already used (replayed message). Nothing was sent.' };
  const flags: Flag[] = [];
  const contact = contactFor(i.deviceId);
  if (S.scamlist.some((e) => e.payeeVpa === i.payeeVpa)) flags.push('PAYEE_REPORTED');
  if (contact?.limitPaise != null && i.amountPaise > contact.limitPaise) flags.push('ABOVE_CONTACT_LIMIT');
  const d = decide(i.evidence, i.sessionRisk ?? 0, flags);
  const rec: PaymentRecord = { ...base, flags, outcome: d.outcome, matchedRule: d.matchedRule, bankRisk: d.bankRisk };
  if (d.outcome === 'ALLOW') {
    rec.rail = { sandboxTxnId: txnId(at) };
    rec.statusDetail = 'Sent through the UPI sandbox.';
  } else if (d.outcome === 'STEP_UP') {
    rec.status = 'COOLING';
    rec.statusDetail = 'Cooling pause: waiting for the payer to re-confirm.';
  } else {
    const name = contact?.name ?? 'Ravi';
    rec.status = 'AWAITING_CONTACT';
    rec.hold = { holdId: i.holdId ?? uid('hold'), contactName: name, requesterName: ownerOf(i.deviceId), createdAt: at, expiresAt: at + HOLD_MS, ackedAt: at + 85 + Math.round(Math.random() * 30) };
    rec.statusDetail = `Held for ${name}. Denied automatically after 120 s.`;
  }
  return rec;
}

function insert(i: MakeInput): PaymentRecord {
  const rec = makePayment(i);
  S.payments.unshift(rec);
  auditAdd('gateway', 'PAYMENT_DECIDED', rec.paymentId, `${rec.outcome} · risk ${rec.bankRisk?.final ?? '—'} · ${rec.amountBand}`, rec.createdAt);
  if (rec.hold) auditAdd('gateway', 'HOLD_PUSHED', rec.hold.holdId, `to ${rec.hold.contactName} in ${((rec.hold.ackedAt! - rec.createdAt) / 1000).toFixed(2)} s`, rec.createdAt);
  return rec;
}

function resolveRec(rec: PaymentRecord, resolution: Resolution, by: string, at = now()) {
  if (!rec.hold) return;
  rec.hold.resolution = resolution;
  rec.updatedAt = at;
  rec.resolvedBy = by;
  if (resolution === 'APPROVED') {
    rec.status = 'SETTLED';
    rec.rail = { sandboxTxnId: txnId(at) };
    rec.statusDetail = `Approved by ${by}. Sent through the UPI sandbox.`;
  } else {
    rec.status = 'DECLINED';
    rec.statusDetail = { DENIED: `Denied by ${by}. No money moved.`, EXPIRED: 'No answer in 120 s. Denied automatically.', CANCELLED_BY_USER: 'Cancelled by the payer. No money moved.' }[resolution];
  }
  auditAdd(by === 'system' ? 'system' : by.toLowerCase(), `HOLD_${resolution}`, rec.hold.holdId, rec.statusDetail, at);
}

function addReport(vpa: string, name: string, at = now()) {
  let e = S.scamlist.find((x) => x.payeeVpa === vpa);
  if (e) { e.reports++; e.lastReportedAt = at; }
  else { e = { payeeVpa: vpa, payeeName: name, reports: 1, firstReportedAt: at, lastReportedAt: at }; S.scamlist.unshift(e); }
  auditAdd('contact', 'SCAM_REPORTED', vpa, `${e.reports} report(s)`, at);
  return e;
}

function seed(): MockState {
  S = empty();
  const t = now();
  const t0 = t - 60 * DAY;
  S.devices = [
    { deviceId: ASHA_DEVICE, ownerName: 'Asha', role: 'PAYER', model: 'Android 14 · demo phone 1', keyId: ASHA_KEY, enrolledAt: t0, lastSeenAt: t - 40_000 },
    { deviceId: RAVI_DEVICE, ownerName: 'Ravi', role: 'CONTACT', model: 'Android 13 · demo phone 2', keyId: RAVI_KEY, enrolledAt: t0 + 3600_000, lastSeenAt: t - 12_000 },
  ];
  S.contacts = [{ contactId: 'ct_ravi_01', name: 'Ravi', protects: 'Asha', protectsDeviceId: ASHA_DEVICE, deviceId: RAVI_DEVICE, limitPaise: 1_000_000, enrolledAt: t0 + 3600_000 }];
  S.keys = [
    { keyId: 'key_asha_tee_0b11', owner: 'Asha', deviceId: ASHA_DEVICE, status: 'ROTATED', storage: 'TEE', algorithm: 'ECDSA P-256', createdAt: t0 - DAY },
    { keyId: ASHA_KEY, owner: 'Asha', deviceId: ASHA_DEVICE, status: 'ACTIVE', storage: 'TEE', algorithm: 'ECDSA P-256', createdAt: t0 },
    { keyId: RAVI_KEY, owner: 'Ravi', deviceId: RAVI_DEVICE, status: 'ACTIVE', storage: 'TEE', algorithm: 'ECDSA P-256', createdAt: t0 + 3600_000 },
    { keyId: 'key_web_sw_55aa', owner: 'Test browser', deviceId: 'dev_web_test', status: 'REVOKED', storage: 'SOFTWARE', algorithm: 'ECDSA P-256', createdAt: t0 + 2 * DAY },
  ];
  auditAdd('system', 'GATEWAY_STARTED', 'gateway', 'SQLite · migrations 7/7', t0 - DAY);
  auditAdd('analyst', 'KEY_ROTATED', 'key_asha_tee_0b11', 'replaced by key_asha_tee_7f3a', t0);
  auditAdd('analyst', 'DEVICE_ENROLLED', ASHA_DEVICE, 'Asha · key in TEE', t0);
  auditAdd('asha', 'CONTACT_LINKED', 'ct_ravi_01', 'Ravi protects Asha (QR)', t0 + 3600_000);
  auditAdd('ravi', 'LIMIT_SET', 'ct_ravi_01', 'ask above ₹10,000', t0 + 3700_000);
  auditAdd('analyst', 'KEY_REVOKED', 'key_web_sw_55aa', 'test browser key', t0 + 2 * DAY);
  S.scamlist = [
    { payeeVpa: 'kyc.verify@mockupi', payeeName: 'KYC Verification Cell', reports: 4, firstReportedAt: t - 21 * DAY, lastReportedAt: t - 3 * DAY },
    { payeeVpa: 'refund.desk@mockupi', payeeName: 'Tax Refund Desk', reports: 2, firstReportedAt: t - 9 * DAY, lastReportedAt: t - 5 * DAY },
  ];
  const amounts = [500, 1200, 250, 4800, 899, 3000, 150, 2200, 640, 1800, 99, 3500, 720, 1450, 300, 2600, 410, 999, 1250, 180, 4100, 560, 2000, 330, 1600, 75, 2900];
  amounts.forEach((r, i) => {
    const payee = PAYEES[i % PAYEES.length];
    const at = t0 + i * 2 * DAY + (9 + (i % 9)) * 3600_000;
    insert({ deviceId: ASHA_DEVICE, payeeName: payee.name, payeeVpa: payee.vpa, amountPaise: r * 100, evidence: [], sessionRisk: 0, novelty: i < 6 ? 'FIRST_SEEN' : 'KNOWN', at, paymentId: `pay_seed_${i}` });
    if (i % 8 === 0) auditAdd('analyst', 'CHECKPOINT_SIGNED', `row ${S.audit.length}`, 'ECDSA P-256 · bank key', at + 60_000);
    if (i % 8 === 0) S.checkpoints.push({ seq: S.audit.length, sig: hex(16) });
  });
  const st = insert({ deviceId: ASHA_DEVICE, payeeName: 'Lakshmi Tiffins', payeeVpa: 'lakshmi.tiffins@mockupi', amountPaise: 180_000, evidence: ['SCREEN_SHARE_ACTIVE', 'OFF_PATTERN_HOUR'], sessionRisk: 32.3, novelty: 'KNOWN', at: t - 6 * DAY, paymentId: SEED_IDS.stepUp });
  Object.assign(st, { status: 'SETTLED', rail: { sandboxTxnId: txnId(st.createdAt) }, statusDetail: 'Re-confirmed after the cooling pause. Sent.', updatedAt: st.createdAt + 21_000 });
  const ap = insert({ deviceId: ASHA_DEVICE, payeeName: 'Priya', payeeVpa: 'priya.s@mockupi', amountPaise: 1_500_000, evidence: [], sessionRisk: 0, novelty: 'KNOWN', at: t - 3 * DAY, paymentId: SEED_IDS.approved });
  resolveRec(ap, 'APPROVED', 'Ravi', ap.createdAt + 41_000);
  const dn = insert({ deviceId: ASHA_DEVICE, payeeName: 'Officer Desk', payeeVpa: 'fake.police@mockupi', amountPaise: 7_500_000, evidence: ['CALL_ACTIVE_GT_30M', 'SCREEN_SHARE_ACTIVE', 'PAYEE_FIRST_SEEN', 'AMOUNT_GT_P99'], sessionRisk: 76.3, novelty: 'FIRST_SEEN', at: t - DAY, paymentId: SEED_IDS.denied, holdId: SEED_IDS.deniedHold });
  resolveRec(dn, 'DENIED', 'Ravi', dn.createdAt + 38_000);
  addReport(dn.payeeVpa, dn.payeeName, dn.createdAt + 40_000);
  S.reported[dn.paymentId] = true;
  insert({ deviceId: ASHA_DEVICE, payeeName: 'Amma', payeeVpa: 'amma.home@mockupi', amountPaise: 200_000, evidence: [], sessionRisk: 0, novelty: 'KNOWN', at: t - 12 * 3600_000, reject: 'replay', paymentId: SEED_IDS.rejected });
  auditAdd('analyst', 'CHECKPOINT_SIGNED', `row ${S.audit.length}`, 'ECDSA P-256 · bank key', t - 11 * 3600_000);
  S.checkpoints.push({ seq: S.audit.length, sig: hex(16) });
  S.payments.slice(0, 4).forEach((p) => wireAdd('POST', '/v1/payments', p.outcome === 'REJECTED' ? 401 : 200, attestationBody(p), p.createdAt));
  return S;
}

function attestationBody(p: PaymentRecord) {
  return {
    instruction: { payeeVpa: p.payeeVpa, amountPaise: p.amountPaise },
    attestation: { deviceId: p.deviceId, keyId: p.keyId, evidence: p.evidence, amountBand: p.amountBand, sessionRisk: p.sessionRisk, payeeNovelty: p.payeeNovelty, nonce: hex(16), ts: p.createdAt },
    signature: `MEUCIQ${hex(20)}…`,
  };
}

function load(): MockState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (S = JSON.parse(raw));
  } catch { /* storage unavailable */ }
  seed();
  save();
  return S;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ }
}

const listeners = new Set<(e: LiveEvent) => void>();
const statusListeners = new Set<(s: ConnStatus) => void>();
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('viraam-mock') : null;
bc?.addEventListener('message', (m: MessageEvent) => {
  load();
  if (m.data?.type === 'status') return statusListeners.forEach((l) => l(m.data.status));
  listeners.forEach((l) => l(m.data as LiveEvent));
});
function emit(...events: LiveEvent[]) {
  save();
  events.forEach((e) => { listeners.forEach((l) => l(e)); bc?.postMessage(e); });
}
const brief = (p: PaymentRecord): HoldBrief => ({
  holdId: p.hold!.holdId, paymentId: p.paymentId, requesterName: p.hold!.requesterName, amountBand: p.amountBand,
  payeeNovelty: p.payeeNovelty ?? 'FIRST_SEEN', evidence: p.evidence, flags: p.flags, createdAt: p.hold!.createdAt,
  expiresAt: p.hold!.expiresAt, resolution: p.hold!.resolution,
});
const upserts = (p: PaymentRecord): LiveEvent[] => {
  const ev: LiveEvent[] = [{ type: 'payment.upsert', payment: clone(p) }];
  if (p.hold && p.status === 'AWAITING_CONTACT') ev.push({ type: 'hold.created', hold: brief(p) });
  if (p.hold?.resolution) ev.push({ type: 'hold.resolved', hold: brief(p) });
  return ev;
};

function sync() {
  load();
  if (S.flags.offline) throw new ApiError('NETWORK', 'Bank server unreachable');
}
const find = (id: string) => {
  const p = S.payments.find((x) => x.paymentId === id);
  if (!p) throw new ApiError('NOT_FOUND', 'Payment not found');
  return p;
};
const findHold = (holdId: string) => {
  const p = S.payments.find((x) => x.hold?.holdId === holdId);
  if (!p) throw new ApiError('NOT_FOUND', 'Hold not found');
  return p;
};

if (typeof window !== 'undefined') {
  setInterval(() => {
    if (!listeners.size) return;
    load();
    const expired = S.payments.filter((p) => p.status === 'AWAITING_CONTACT' && p.hold && now() > p.hold.expiresAt);
    expired.forEach((p) => resolveRec(p, 'EXPIRED', 'system'));
    if (expired.length) emit(...expired.flatMap(upserts));
  }, 1000);
}

const latency = () => sleep(120 + Math.random() * 160);

function scenarioInput(s: Scenario): MakeInput {
  const k = PAYEES[0];
  switch (s) {
    case 'normal': return { deviceId: ASHA_DEVICE, payeeName: k.name, payeeVpa: k.vpa, amountPaise: 50_000, evidence: [], sessionRisk: 0, novelty: 'KNOWN' };
    case 'digital_arrest': {
      const ev = ['CALL_ACTIVE_GT_30M', 'REMOTE_ACCESS_SERVICE_ACTIVE', 'SCREEN_SHARE_ACTIVE', 'PAYEE_FIRST_SEEN', 'AMOUNT_GT_P99', 'OFF_PATTERN_HOUR'];
      return { deviceId: ASHA_DEVICE, payeeName: SCAM_PAYEE.name, payeeVpa: SCAM_PAYEE.vpa, amountPaise: 20_000_000, evidence: ev, sessionRisk: deviceRisk(ev, true), novelty: 'FIRST_SEEN' };
    }
    case 'family_call': return { deviceId: ASHA_DEVICE, payeeName: 'Amma', payeeVpa: 'amma.home@mockupi', amountPaise: 300_000, evidence: ['CALL_LONG_KNOWN_CALLER'], sessionRisk: 6, novelty: 'KNOWN' };
    case 'viraam_off': return { deviceId: null, payeeName: SCAM_PAYEE.name, payeeVpa: SCAM_PAYEE.vpa, amountPaise: 20_000_000, evidence: [], sessionRisk: null, novelty: null, unattested: true };
    case 'cooling': {
      const ev = ['SCREEN_SHARE_ACTIVE', 'PAYEE_FIRST_SEEN'];
      return { deviceId: ASHA_DEVICE, payeeName: COOLING_PAYEE.name, payeeVpa: COOLING_PAYEE.vpa, amountPaise: 850_000, evidence: ev, sessionRisk: deviceRisk(ev, true), novelty: 'FIRST_SEEN' };
    }
  }
}

function verifyChain(): AuditVerify {
  let prevHash = '0'.repeat(64);
  const total = S.checkpoints.length;
  for (const row of S.audit) {
    const { hash, ...body } = row;
    if (body.prevHash !== prevHash || sha256(JSON.stringify(body)) !== hash)
      return { intact: false, rows: S.audit.length, brokenAt: row.seq, checkpoints: { valid: S.checkpoints.filter((c) => c.seq < row.seq).length, total } };
    prevHash = hash;
  }
  return { intact: true, rows: S.audit.length, checkpoints: { valid: total, total } };
}

export function mockAdapter(): ApiClient {
  load();
  return {
    mode: 'mock',
    setToken() {},
    async login(username, password) {
      await latency();
      if (password !== 'demo' || !['analyst', 'viewer'].includes(username)) throw new ApiError('UNAUTHORIZED', 'Wrong username or password');
      return { token: `mock.${username}.${hex(12)}`, role: username as 'analyst' | 'viewer', username };
    },
    async health() { await latency(); sync(); return { ok: true, db: 'SQLite', version: 'mock-0.1', latencyMs: 9 + Math.round(Math.random() * 8) }; },
    async listPayments(q = {}) {
      await sleep(60); sync();
      return clone(S.payments.filter((p) => (!q.outcome || p.outcome === q.outcome) && (!q.status || p.status === q.status) && (!q.deviceId || p.deviceId === q.deviceId)));
    },
    async getPayment(id) { await sleep(60); sync(); return clone(find(id)); },
    async createPayment(d) {
      await latency(); sync();
      const t = now();
      S.recent = S.recent.filter((x) => t - x < 60_000);
      if (S.recent.length >= 6) {
        S.rateLimited++; save();
        throw new ApiError('RATE_LIMITED', 'Too many payments', Math.ceil((60_000 - (t - S.recent[0])) / 1000));
      }
      S.recent.push(t);
      const stats = payerStats(S.payments, d.deviceId);
      const novelty = stats.noveltyOf(d.payeeVpa);
      const evidence = deriveEvidence(d.context, { novelty, amountPaise: d.amountPaise, usualMaxPaise: stats.usualMaxPaise, thresholdSec: d.longCallThresholdSec, recognise: d.recogniseContacts });
      const reject = S.flags.tamperNext ? ('signature' as const) : undefined;
      S.flags.tamperNext = false;
      const rec = insert({ deviceId: d.deviceId, payeeName: d.payeeName, payeeVpa: d.payeeVpa, amountPaise: d.amountPaise, evidence, sessionRisk: deviceRisk(evidence, d.modelOn), novelty, reject });
      wireAdd('POST', '/v1/payments', reject ? 401 : 200, attestationBody(rec));
      emit(...upserts(rec));
      return clone(rec);
    },
    async confirmPayment(id) {
      await latency(); sync();
      const p = find(id);
      if (p.status !== 'COOLING') throw new ApiError('BAD_REQUEST', 'Not cooling');
      if (now() < p.createdAt + COOL_MS) throw new ApiError('BAD_REQUEST', 'Cooling pause not finished');
      Object.assign(p, { status: 'SETTLED', rail: { sandboxTxnId: txnId(now()) }, statusDetail: 'Re-confirmed after the cooling pause. Sent.', updatedAt: now() });
      auditAdd('asha', 'STEP_UP_CONFIRMED', id, 'payer re-confirmed');
      wireAdd('POST', `/v1/payments/${id}/confirm`, 200, { paymentId: id, signature: `MEUCIQ${hex(20)}…` });
      emit(...upserts(p));
      return clone(p);
    },
    async cancelPayment(id) {
      await latency(); sync();
      const p = find(id);
      if (p.status === 'AWAITING_CONTACT') resolveRec(p, 'CANCELLED_BY_USER', 'Asha');
      else if (p.status === 'COOLING') {
        Object.assign(p, { status: 'DECLINED', statusDetail: 'Cancelled by the payer during the cooling pause.', updatedAt: now() });
        auditAdd('asha', 'STEP_UP_CANCELLED', id, 'payer cancelled');
      }
      wireAdd('POST', `/v1/payments/${id}/cancel`, 200, { paymentId: id });
      emit(...upserts(p));
      return clone(p);
    },
    async resolveHold(holdId, decision, opts = {}) {
      await latency(); sync();
      const p = findHold(holdId);
      if (p.status !== 'AWAITING_CONTACT') throw new ApiError('BAD_REQUEST', 'Already resolved');
      const by = opts.actor === 'ANALYST' ? 'Bank analyst' : p.hold!.contactName;
      resolveRec(p, decision === 'APPROVE' ? 'APPROVED' : 'DENIED', by);
      if (opts.report) { addReport(p.payeeVpa, p.payeeName); S.reported[p.paymentId] = true; }
      wireAdd('POST', `/v1/holds/${holdId}/resolve`, 200, { holdId, decision, report: !!opts.report, signature: `MEUCIQ${hex(20)}…` });
      emit(...upserts(p));
      return clone(p);
    },
    async pendingHolds() { await sleep(60); sync(); return S.payments.filter((p) => p.status === 'AWAITING_CONTACT').map(brief); },
    async getHold(holdId) { await sleep(60); sync(); return brief(findHold(holdId)); },
    async contactDecisions() {
      await sleep(60); sync();
      return S.payments.filter((p) => p.hold?.resolution).map((p) => ({
        holdId: p.hold!.holdId, paymentId: p.paymentId, amountBand: p.amountBand, resolution: p.hold!.resolution!,
        reported: !!S.reported[p.paymentId], at: p.updatedAt, evidence: p.evidence, flags: p.flags ?? [],
      }));
    },
    async setContactLimit(limitPaise) {
      await latency(); sync();
      const c = S.contacts[0];
      c.limitPaise = limitPaise;
      auditAdd('ravi', limitPaise == null ? 'LIMIT_REMOVED' : 'LIMIT_SET', c.contactId, limitPaise == null ? 'no limit' : `ask above ₹${(limitPaise / 100).toLocaleString('en-IN')}`);
      wireAdd('POST', '/v1/contacts/limit', 200, { contactId: c.contactId, limitPaise, signature: `MEUCIQ${hex(20)}…` });
      emit({ type: 'refresh' });
      return clone(c);
    },
    async getContacts() { await sleep(60); sync(); return clone(S.contacts); },
    async report({ payeeVpa, payeeName, paymentId }) {
      await latency(); sync();
      const e = addReport(payeeVpa, payeeName);
      if (paymentId) S.reported[paymentId] = true;
      wireAdd('POST', '/v1/reports', 200, { payeeVpa, paymentId });
      emit({ type: 'refresh' });
      return clone(e);
    },
    async scamlist() { await sleep(60); sync(); return clone(S.scamlist); },
    async clearScam(vpa) {
      await latency(); sync();
      S.scamlist = S.scamlist.filter((e) => e.payeeVpa !== vpa);
      auditAdd('analyst', 'SCAMLIST_CLEARED', vpa, 'false report');
      emit({ type: 'refresh' });
    },
    async devices() { await sleep(60); sync(); return clone(S.devices); },
    async keys() { await sleep(60); sync(); return clone(S.keys); },
    async revokeKey(keyId) {
      await latency(); sync();
      const k = S.keys.find((x) => x.keyId === keyId);
      if (k) { k.status = 'REVOKED'; auditAdd('analyst', 'KEY_REVOKED', keyId, k.owner); }
      emit({ type: 'refresh' });
    },
    async rotateKey(deviceId) {
      await latency(); sync();
      const dev = S.devices.find((d) => d.deviceId === deviceId)!;
      S.keys.forEach((k) => { if (k.deviceId === deviceId && k.status === 'ACTIVE') k.status = 'ROTATED'; });
      const k: KeyInfo = { keyId: `key_${dev.ownerName.toLowerCase()}_tee_${hex(4)}`, owner: dev.ownerName, deviceId, status: 'ACTIVE', storage: 'TEE', algorithm: 'ECDSA P-256', createdAt: now() };
      S.keys.push(k);
      auditAdd(dev.ownerName.toLowerCase(), 'KEY_ROTATED', dev.keyId, `replaced by ${k.keyId}`);
      dev.keyId = k.keyId;
      emit({ type: 'refresh' });
      return clone(k);
    },
    async issueInvite(kind) {
      await latency(); sync();
      const code = `${code4()}-${code4()}`;
      auditAdd(kind === 'DEVICE' ? 'analyst' : 'asha', 'INVITE_ISSUED', kind, `code ${code.slice(0, 2)}••-••••`);
      emit({ type: 'refresh' });
      return { code, qrPayload: `viraam://enrol?server=${encodeURIComponent(DEMO_SERVER)}&code=${code}&kind=${kind}`, expiresAt: now() + 600_000 };
    },
    async audit() { await sleep(60); sync(); return clone(S.audit).reverse(); },
    async verifyAudit() { await latency(); sync(); return verifyChain(); },
    async signCheckpoint() {
      await latency(); sync();
      auditAdd('analyst', 'CHECKPOINT_SIGNED', `row ${S.audit.length}`, 'ECDSA P-256 · bank key');
      S.checkpoints.push({ seq: S.audit.length, sig: hex(16) });
      emit({ type: 'refresh' });
    },
    async wire() { await sleep(60); sync(); return clone(S.wire); },
    async metrics() {
      await sleep(60); sync();
      const lat = S.payments.map((p) => p.latencyMs ?? 50).sort((a, b) => a - b);
      const push = S.payments.filter((p) => p.hold?.ackedAt).map((p) => (p.hold!.ackedAt! - p.hold!.createdAt) / 1000).sort((a, b) => a - b);
      const c = (o: string) => S.payments.filter((p) => p.outcome === o).length;
      return {
        db: 'SQLite', p95DecisionMs: Math.round((lat[Math.floor(lat.length * 0.95)] ?? 0) * 10 + 9) / 10,
        holdPushP50S: Math.round((push[Math.floor(push.length / 2)] ?? 0) * 100) / 100,
        counts: { ALLOW: c('ALLOW'), STEP_UP: c('STEP_UP'), HOLD: c('HOLD'), REJECTED: c('REJECTED') }, rateLimited: S.rateLimited,
      };
    },
    subscribe(cb, onStatus) {
      listeners.add(cb);
      if (onStatus) { statusListeners.add(onStatus); onStatus(S.flags.offline ? 'reconnecting' : 'live'); }
      return () => { listeners.delete(cb); if (onStatus) statusListeners.delete(onStatus); };
    },
    demo: {
      async reset() { localStorage.removeItem(KEY); seed(); emit({ type: 'refresh' }); statusListeners.forEach((l) => l('live')); },
      async simulate(s) {
        load();
        const rec = insert(scenarioInput(s));
        wireAdd('POST', '/v1/payments', 200, attestationBody(rec));
        emit(...upserts(rec));
        return clone(rec);
      },
      setTamperNext(on) { load(); S.flags.tamperNext = on; save(); },
      setOffline(on) {
        load(); S.flags.offline = on; save();
        const st: ConnStatus = on ? 'reconnecting' : 'live';
        statusListeners.forEach((l) => l(st));
        bc?.postMessage({ type: 'status', status: st });
      },
      async tamperAudit() { load(); if (S.audit[2]) S.audit[2].details += ' (edited)'; emit({ type: 'refresh' }); },
      flags() { load(); return { ...S.flags }; },
    },
  };
}
