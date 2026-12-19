export type Outcome = 'ALLOW' | 'STEP_UP' | 'HOLD' | 'REJECTED' | 'UNATTESTED';
export type Status = 'COOLING' | 'AWAITING_CONTACT' | 'SETTLED' | 'DECLINED' | 'REJECTED' | 'RAIL_ERROR';
export type EvidenceCode =
  | 'CALL_ACTIVE_GT_30M'
  | 'CALL_LONG_KNOWN_CALLER'
  | 'SCREEN_SHARE_ACTIVE'
  | 'REMOTE_ACCESS_SERVICE_ACTIVE'
  | 'PAYEE_FIRST_SEEN'
  | 'AMOUNT_GT_P99'
  | 'OFF_PATTERN_HOUR'
  | 'SIDELOADED_APP_RECENT'
  | 'RAPID_APP_SWITCHING';
export type Flag = 'ABOVE_CONTACT_LIMIT' | 'PAYEE_REPORTED';
export type AmountBand = 'UNDER_1K' | '1K_TO_10K' | '10K_TO_1L' | '1L_TO_5L' | 'ABOVE_5L';
export type Novelty = 'KNOWN' | 'RECENT' | 'FIRST_SEEN';
export type Resolution = 'APPROVED' | 'DENIED' | 'EXPIRED' | 'CANCELLED_BY_USER';

export interface Checks { schema: boolean; keyKnown: boolean; signature: boolean; fresh: boolean; binding: boolean; nonceUnused: boolean }
export interface BankRisk { deviceRisk: number; rules: number; model: number | null; final: number; topContributors: { factor: string; points: number }[] }
export interface Hold { holdId: string; contactName: string; requesterName: string; createdAt: number; expiresAt: number; ackedAt?: number; resolution?: Resolution }

export interface PaymentRecord {
  paymentId: string; deviceId: string | null; payeeName: string; payeeVpa: string; amountPaise: number;
  amountBand: string; status: Status; outcome: Outcome; evidence: string[]; flags?: Flag[];
  sessionRisk: number | null; payeeNovelty: Novelty | null; matchedRule: { id: string; description: string } | null;
  bankRisk?: BankRisk; checks: Checks | null; hold?: Hold; rail?: { sandboxTxnId: string };
  statusDetail: string; keyStorage?: string; createdAt: number; updatedAt: number;
  keyId?: string; latencyMs?: number; resolvedBy?: string;
}

export interface HoldBrief {
  holdId: string; paymentId: string; requesterName: string; amountBand: string; payeeNovelty: string;
  evidence: string[]; flags?: string[]; createdAt: number; expiresAt: number; resolution?: string;
}
export interface ScamListEntry { payeeVpa: string; payeeName: string; reports: number; firstReportedAt: number; lastReportedAt: number }

export interface Device { deviceId: string; ownerName: string; role: 'PAYER' | 'CONTACT'; model: string; keyId: string; enrolledAt: number; lastSeenAt: number }
export interface Contact { contactId: string; name: string; protects: string; protectsDeviceId: string; deviceId: string; limitPaise: number | null; enrolledAt: number }
export interface KeyInfo { keyId: string; owner: string; deviceId: string; status: 'ACTIVE' | 'REVOKED' | 'ROTATED'; storage: 'TEE' | 'SOFTWARE'; algorithm: string; createdAt: number }
export interface AuditRow { seq: number; at: number; actor: string; action: string; subject: string; details: string; prevHash: string; hash: string }
export interface AuditVerify { intact: boolean; rows: number; brokenAt?: number; checkpoints: { valid: number; total: number } }
export interface WireEntry { id: string; at: number; method: string; path: string; status: number; body: unknown; privacyOk: boolean }
export interface Metrics {
  db: 'SQLite' | 'PostgreSQL'; p95DecisionMs: number; holdPushP50S: number;
  counts: { ALLOW: number; STEP_UP: number; HOLD: number; REJECTED: number }; rateLimited: number;
}
export interface Health { ok: boolean; db: string; version: string; latencyMs: number }
export type Role = 'analyst' | 'viewer';
export interface Session { token: string; role: Role; username: string }
export interface Invite { code: string; qrPayload: string; expiresAt: number }
export interface ContactDecision { holdId: string; paymentId: string; amountBand: string; resolution: Resolution; reported: boolean; at: number; evidence: string[]; flags: string[] }

export interface DeviceContext {
  call: 'NONE' | 'UNKNOWN' | 'KNOWN'; callSeconds: number; screenShared: boolean; remoteApp: boolean;
  offHour: boolean; sideloaded: boolean; rapidSwitching: boolean;
}
export interface PaymentDraft {
  deviceId: string; payeeName: string; payeeVpa: string; amountPaise: number; context: DeviceContext;
  longCallThresholdSec: number; recogniseContacts: boolean; modelOn: boolean;
}

export type LiveEvent =
  | { type: 'payment.upsert'; payment: PaymentRecord }
  | { type: 'hold.created'; hold: HoldBrief }
  | { type: 'hold.resolved'; hold: HoldBrief }
  | { type: 'refresh' };
export type ConnStatus = 'connecting' | 'live' | 'reconnecting';
export type Scenario = 'normal' | 'digital_arrest' | 'family_call' | 'viraam_off' | 'cooling';

export type ApiErrorCode = 'NETWORK' | 'RATE_LIMITED' | 'UNAUTHORIZED' | 'NOT_FOUND' | 'BAD_REQUEST';
export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message: string, public retryAfterS?: number) { super(message); }
}

export interface PaymentQuery { outcome?: string; status?: string; deviceId?: string }

export interface DemoControls {
  reset(): Promise<void>;
  simulate(s: Scenario): Promise<PaymentRecord>;
  setTamperNext(on: boolean): void;
  setOffline(on: boolean): void;
  tamperAudit(): Promise<void>;
  flags(): { tamperNext: boolean; offline: boolean };
}

export interface ApiClient {
  mode: 'mock' | 'real';
  setToken(token: string | null): void;
  login(username: string, password: string): Promise<Session>;
  health(): Promise<Health>;
  listPayments(q?: PaymentQuery): Promise<PaymentRecord[]>;
  getPayment(id: string): Promise<PaymentRecord>;
  createPayment(draft: PaymentDraft): Promise<PaymentRecord>;
  confirmPayment(id: string): Promise<PaymentRecord>;
  cancelPayment(id: string): Promise<PaymentRecord>;
  resolveHold(holdId: string, decision: 'APPROVE' | 'DENY', opts?: { report?: boolean; actor?: 'CONTACT' | 'ANALYST' }): Promise<PaymentRecord>;
  pendingHolds(): Promise<HoldBrief[]>;
  getHold(holdId: string): Promise<HoldBrief>;
  contactDecisions(): Promise<ContactDecision[]>;
  setContactLimit(limitPaise: number | null): Promise<Contact>;
  getContacts(): Promise<Contact[]>;
  report(input: { payeeVpa: string; payeeName: string; paymentId?: string }): Promise<ScamListEntry>;
  scamlist(): Promise<ScamListEntry[]>;
  clearScam(payeeVpa: string): Promise<void>;
  devices(): Promise<Device[]>;
  keys(): Promise<KeyInfo[]>;
  revokeKey(keyId: string): Promise<void>;
  rotateKey(deviceId: string): Promise<KeyInfo>;
  issueInvite(kind: 'DEVICE' | 'CONTACT'): Promise<Invite>;
  audit(): Promise<AuditRow[]>;
  verifyAudit(): Promise<AuditVerify>;
  signCheckpoint(): Promise<void>;
  wire(): Promise<WireEntry[]>;
  metrics(): Promise<Metrics>;
  subscribe(cb: (e: LiveEvent) => void, onStatus?: (s: ConnStatus) => void): () => void;
  demo?: DemoControls;
}
