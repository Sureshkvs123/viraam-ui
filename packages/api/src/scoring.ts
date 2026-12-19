import type { AmountBand, BankRisk, DeviceContext, EvidenceCode, Flag, Novelty, Outcome, PaymentRecord } from './types';

export const EVIDENCE_POINTS: Record<EvidenceCode, number> = {
  CALL_ACTIVE_GT_30M: 22,
  CALL_LONG_KNOWN_CALLER: 6,
  SCREEN_SHARE_ACTIVE: 24.3,
  REMOTE_ACCESS_SERVICE_ACTIVE: 26,
  PAYEE_FIRST_SEEN: 12,
  AMOUNT_GT_P99: 18,
  OFF_PATTERN_HOUR: 8,
  SIDELOADED_APP_RECENT: 10,
  RAPID_APP_SWITCHING: 9,
};
export const EVIDENCE_CODES = Object.keys(EVIDENCE_POINTS) as EvidenceCode[];
export const FLAGS: Flag[] = ['ABOVE_CONTACT_LIMIT', 'PAYEE_REPORTED'];
export const AMOUNT_BANDS: AmountBand[] = ['UNDER_1K', '1K_TO_10K', '10K_TO_1L', '1L_TO_5L', 'ABOVE_5L'];
export const USUAL_HOURS = { from: 7, to: 22 };

const round1 = (n: number) => Math.round(n * 10) / 10;

export function amountBand(paise: number): AmountBand {
  const r = paise / 100;
  if (r < 1000) return 'UNDER_1K';
  if (r < 10000) return '1K_TO_10K';
  if (r < 100000) return '10K_TO_1L';
  if (r < 500000) return '1L_TO_5L';
  return 'ABOVE_5L';
}

export function deriveEvidence(
  ctx: DeviceContext,
  o: { novelty: Novelty; amountPaise: number; usualMaxPaise: number; thresholdSec: number; recognise: boolean },
): EvidenceCode[] {
  const ev: EvidenceCode[] = [];
  if (ctx.call !== 'NONE' && ctx.callSeconds >= o.thresholdSec)
    ev.push(ctx.call === 'KNOWN' && o.recognise ? 'CALL_LONG_KNOWN_CALLER' : 'CALL_ACTIVE_GT_30M');
  if (ctx.screenShared) ev.push('SCREEN_SHARE_ACTIVE');
  if (ctx.remoteApp) ev.push('REMOTE_ACCESS_SERVICE_ACTIVE');
  if (o.novelty === 'FIRST_SEEN') ev.push('PAYEE_FIRST_SEEN');
  if (o.usualMaxPaise > 0 && o.amountPaise > o.usualMaxPaise * 2) ev.push('AMOUNT_GT_P99');
  if (ctx.offHour) ev.push('OFF_PATTERN_HOUR');
  if (ctx.sideloaded) ev.push('SIDELOADED_APP_RECENT');
  if (ctx.rapidSwitching) ev.push('RAPID_APP_SWITCHING');
  return ev;
}

const sumPoints = (ev: string[]) => ev.reduce((s, c) => s + (EVIDENCE_POINTS[c as EvidenceCode] ?? 0), 0);
const isCoercion = (ev: string[]) =>
  ev.includes('CALL_ACTIVE_GT_30M') && (ev.includes('SCREEN_SHARE_ACTIVE') || ev.includes('REMOTE_ACCESS_SERVICE_ACTIVE'));

// Stand-in for the exported Gradient Boosting / Logistic Regression model.
export function modelScore(ev: string[]): number {
  if (!ev.length) return 0;
  const z = -3 + 0.06 * sumPoints(ev) + (isCoercion(ev) ? 1.4 : 0);
  return round1(100 / (1 + Math.exp(-z)));
}

export function deviceRisk(ev: string[], modelOn: boolean): number {
  const rules = Math.min(100, sumPoints(ev));
  return round1(modelOn ? Math.max(rules, modelScore(ev)) : rules);
}

export function decide(ev: string[], devRisk: number, flags: Flag[]): { outcome: Outcome; matchedRule: { id: string; description: string }; bankRisk: BankRisk } {
  const rules = round1(Math.min(100, sumPoints(ev)));
  const model = modelScore(ev);
  const final = round1(Math.max(devRisk, rules, model));
  const topContributors = ev
    .map((c) => ({ factor: c, points: EVIDENCE_POINTS[c as EvidenceCode] ?? 0 }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 3);
  const bankRisk = { deviceRisk: devRisk, rules, model, final, topContributors };
  const r = (outcome: Outcome, id: string, description: string) => ({ outcome, matchedRule: { id, description }, bankRisk });
  if (flags.includes('PAYEE_REPORTED')) return r('HOLD', 'R-HOLD-REPORTED', 'Payee is on the community scam list');
  if (flags.includes('ABOVE_CONTACT_LIMIT')) return r('HOLD', 'R-HOLD-LIMIT', "Amount is above the trusted contact's limit");
  if (isCoercion(ev)) return r('HOLD', 'R-HOLD-COERCION', 'Long unknown call while the screen is shared or controlled');
  if (final >= 70) return r('HOLD', 'R-HOLD-RISK', 'Combined risk is 70 or more');
  if (final >= 30) return r('STEP_UP', 'R-STEPUP-RISK', 'Combined risk between 30 and 70');
  return r('ALLOW', 'R-ALLOW-BASE', 'Risk below 30');
}

export function payerStats(payments: PaymentRecord[], deviceId: string) {
  const sent = payments.filter((p) => p.deviceId === deviceId && p.status === 'SETTLED' && p.outcome === 'ALLOW');
  const settledTo = (vpa: string) =>
    payments.filter((p) => p.deviceId === deviceId && p.status === 'SETTLED' && p.payeeVpa === vpa).length;
  return {
    count: sent.length,
    usualMaxPaise: sent.reduce((m, p) => Math.max(m, p.amountPaise), 0),
    noveltyOf: (vpa: string): Novelty => {
      const n = settledTo(vpa);
      return n >= 2 ? 'KNOWN' : n === 1 ? 'RECENT' : 'FIRST_SEEN';
    },
  };
}

export function isOffHour(ms: number) {
  const h = new Date(ms).getHours();
  return h < USUAL_HOURS.from || h >= USUAL_HOURS.to;
}

export function orderedReasons(p: { evidence: string[]; flags?: string[] }) {
  return [...(p.flags ?? []), ...p.evidence];
}
