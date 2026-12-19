import { Fragment, useState, type ReactNode } from 'react';
import { Search, ShieldCheck, ShieldAlert, PenLine, Ban, Trash2, KeyRound } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents, type AuditVerify, type Invite } from '@viraam/api';
import { Button, Card, Chip, Money, OutcomeBadge, QR, Segmented, cx, displayOutcome, fmtDateTime } from '@viraam/ui';
import { useRole } from './session';

function useLive<T>(fn: () => Promise<T>) {
  const q = useAsync(fn, []);
  useLiveEvents(() => q.reload());
  return q;
}

export function Table({ head, children, testId }: { head: string[]; children: ReactNode; testId?: string }) {
  return (
    <div className="overflow-x-auto rounded-card bg-white shadow-soft">
      <table className="w-full min-w-[760px] text-left" data-testid={testId}>
        <thead><tr className="border-b-2 border-ink">{head.map((h) => <th key={h} scope="col" className="px-4 py-3 text-micro font-bold uppercase tracking-wider text-g-600">{h}</th>)}</tr></thead>
        <tbody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:border-b [&_tr]:border-g-100">{children}</tbody>
      </table>
    </div>
  );
}

const H1 = ({ children }: { children: ReactNode }) => <h1 className="mb-4 font-display text-h1 font-bold">{children}</h1>;

export function HistoryTable() {
  const { t } = useI18n();
  const [f, setF] = useState('ALL');
  const [q, setQ] = useState('');
  const { data } = useLive(() => api.listPayments());
  const rows = (data ?? []).filter((p) => (f === 'ALL' || p.outcome === f) && `${p.payeeName} ${p.payeeVpa} ${p.paymentId}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <section>
      <H1>{t('c.nav.history')}</H1>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented label={t('col.outcome')} value={f} onChange={setF} testId="history-outcome-filter" options={['ALL', 'ALLOW', 'STEP_UP', 'HOLD', 'REJECTED'].map((v) => ({ value: v, label: v === 'ALL' ? t('filter.all') : v }))} />
        <label className="relative ml-auto w-full max-w-md">
          <span className="sr-only">{t('c.search')}</span>
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('c.search')} data-testid="history-search" className="min-h-[3rem] w-full rounded-pill border-[1.5px] border-g-200 bg-white pl-11 pr-4 outline-none focus:border-ink" />
        </label>
      </div>
      <Table testId="history-table" head={[t('col.time'), t('col.outcome'), t('col.status'), t('col.payee'), t('col.amount'), t('col.band'), t('col.risk'), t('col.device')]}>
        {rows.map((p) => (
          <tr key={p.paymentId}>
            <td className="whitespace-nowrap font-mono text-small">{fmtDateTime(p.createdAt)}</td>
            <td><OutcomeBadge outcome={displayOutcome(p)} size="sm" /></td>
            <td className="font-mono text-small">{p.status}</td>
            <td><span className="block font-semibold">{p.payeeName}</span><code className="text-micro text-g-600">{p.payeeVpa}</code></td>
            <td><Money paise={p.amountPaise} className="font-semibold" /></td>
            <td className="font-mono text-micro">{p.amountBand}</td>
            <td className="font-mono font-semibold">{p.bankRisk?.final ?? '—'}</td>
            <td className="font-mono text-micro">{p.deviceId ?? '—'}</td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={8} className="text-center text-g-500">{t('c.noData')}</td></tr>}
      </Table>
    </section>
  );
}

export function ScamList() {
  const { t } = useI18n();
  const role = useRole();
  const { data } = useLive(() => api.scamlist());
  return (
    <section>
      <H1>{t('c.scam.title')}</H1>
      <Card dark className="mb-5 flex max-w-4xl items-start gap-4"><ShieldAlert size={28} className="shrink-0" /><p>{t('c.scam.explain')}</p></Card>
      <Table testId="scamlist-table" head={[t('col.upi'), t('col.name'), t('col.reports'), t('col.first'), t('col.last'), '']}>
        {(data ?? []).map((e) => (
          <tr key={e.payeeVpa} data-testid={`scam-row-${e.payeeVpa}`}>
            <td className="font-mono font-semibold">{e.payeeVpa}</td>
            <td>{e.payeeName}</td>
            <td><Chip tone="black">{e.reports}</Chip></td>
            <td className="font-mono text-small">{fmtDateTime(e.firstReportedAt)}</td>
            <td className="font-mono text-small">{fmtDateTime(e.lastReportedAt)}</td>
            <td className="text-right">{role === 'analyst' && <Button size="md" variant="secondary" icon={<Trash2 size={16} />} onClick={() => api.clearScam(e.payeeVpa)} data-testid={`scam-clear-${e.payeeVpa}`}>{t('c.scam.clear')}</Button>}</td>
          </tr>
        ))}
        {!data?.length && <tr><td colSpan={6} className="text-center text-g-500">{t('c.noData')}</td></tr>}
      </Table>
    </section>
  );
}

export function Devices() {
  const { t } = useI18n();
  const role = useRole();
  const devices = useLive(() => api.devices());
  const contacts = useLive(() => api.getContacts());
  const keys = useLive(() => api.keys());
  const [invite, setInvite] = useState<Invite | null>(null);
  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-1 space-y-6">
          <div>
            <H1>{t('c.dev.phones')}</H1>
            <Table testId="devices-table" head={['ID', t('col.owner'), t('col.role'), 'Model', t('col.key'), t('col.lastSeen')]}>
              {(devices.data ?? []).map((d) => (
                <tr key={d.deviceId}><td className="font-mono text-small">{d.deviceId}</td><td className="font-semibold">{d.ownerName}</td><td><Chip tone={d.role === 'PAYER' ? 'black' : 'outline'}>{d.role}</Chip></td><td className="text-small">{d.model}</td><td className="font-mono text-small">{d.keyId}</td><td className="font-mono text-small">{fmtDateTime(d.lastSeenAt)}</td></tr>
              ))}
            </Table>
          </div>
          <div>
            <h2 className="mb-3 text-h2 font-bold">{t('c.dev.contacts')}</h2>
            <Table testId="contacts-table" head={['ID', t('col.name'), t('col.protects'), t('col.limit'), t('col.created')]}>
              {(contacts.data ?? []).map((c) => (
                <tr key={c.contactId}><td className="font-mono text-small">{c.contactId}</td><td className="font-semibold">{c.name}</td><td>{c.protects}</td><td>{c.limitPaise == null ? '—' : <Money paise={c.limitPaise} />}</td><td className="font-mono text-small">{fmtDateTime(c.enrolledAt)}</td></tr>
              ))}
            </Table>
          </div>
        </div>
        <Card className="w-full max-w-sm" data-testid="enrolment-card">
          <h2 className="mb-3 font-bold">{t('c.dev.issue')}</h2>
          {invite ? (
            <div className="flex flex-col items-center text-center">
              <QR value={invite.qrPayload} size={200} label={t('c.dev.issued')} testId="enrolment-qr" />
              <p className="mt-3 text-micro font-semibold text-g-600">{t('c.dev.issued')}</p>
              <p className="font-mono text-[1.75rem] font-semibold tracking-[0.12em]" data-testid="enrolment-code">{invite.code}</p>
            </div>
          ) : <p className="mb-3 text-small text-g-600">QR + one-time code</p>}
          {role === 'analyst' && <Button full size="md" className="mt-3" icon={<KeyRound size={18} />} onClick={async () => setInvite(await api.issueInvite('DEVICE'))} data-testid="issue-enrolment-button">{t('c.dev.issue')}</Button>}
        </Card>
      </div>
      <div>
        <h2 className="mb-3 text-h2 font-bold">{t('c.dev.keys')}</h2>
        <Table testId="keys-table" head={[t('col.key'), t('col.owner'), t('col.status'), t('col.storage'), 'Algorithm', t('col.created'), '']}>
          {(keys.data ?? []).map((k) => (
            <tr key={k.keyId} data-testid={`key-row-${k.keyId}`}>
              <td className="font-mono font-semibold">{k.keyId}</td><td>{k.owner}</td>
              <td><Chip tone={k.status === 'ACTIVE' ? 'black' : k.status === 'REVOKED' ? 'hatch' : 'outline'}><span className={k.status === 'REVOKED' ? 'rounded bg-white px-1' : ''}>{k.status}</span></Chip></td>
              <td><Chip tone={k.storage === 'TEE' ? 'black' : 'grey'}>{k.storage}</Chip></td>
              <td className="text-small">{k.algorithm}</td><td className="font-mono text-small">{fmtDateTime(k.createdAt)}</td>
              <td className="text-right">{role === 'analyst' && k.status === 'ACTIVE' && <Button size="md" variant="secondary" icon={<Ban size={16} />} onClick={() => api.revokeKey(k.keyId)} data-testid={`revoke-${k.keyId}`}>{t('c.dev.revoke')}</Button>}</td>
            </tr>
          ))}
        </Table>
      </div>
    </section>
  );
}

export function Audit() {
  const { t } = useI18n();
  const role = useRole();
  const { data } = useLive(() => api.audit());
  const [v, setV] = useState<AuditVerify | null>(null);
  const verify = async () => setV(await api.verifyAudit());
  return (
    <section>
      <H1>{t('c.audit.title')}</H1>
      <div className="mb-5 flex flex-wrap gap-3">
        <Button icon={<ShieldCheck size={20} />} onClick={verify} data-testid="verify-chain-button">{t('c.audit.verify')}</Button>
        {role === 'analyst' && <Button variant="secondary" icon={<PenLine size={20} />} onClick={async () => { await api.signCheckpoint(); setV(null); }} data-testid="sign-checkpoint-button">{t('c.audit.sign')}</Button>}
        {role === 'analyst' && api.demo && <Button variant="ghost" onClick={async () => { await api.demo!.tamperAudit(); setV(null); }} data-testid="tamper-audit-button">{t('c.audit.tamper')}</Button>}
      </div>
      {v && (
        <div role="status" data-testid="verify-result" className={cx('rise mb-6 flex items-center gap-5 rounded-card p-7', v.intact ? 'on-dark bg-ink text-white' : 'hatch border-[3px] border-ink bg-white')}>
          {v.intact ? <ShieldCheck size={56} /> : <ShieldAlert size={56} />}
          <p className={cx('font-display text-[2.25rem] font-bold leading-tight', !v.intact && 'rounded-xl bg-white px-3')}>
            {v.intact ? t('c.audit.intact', { rows: v.rows, ok: v.checkpoints.valid, total: v.checkpoints.total }) : t('c.audit.broken', { row: v.brokenAt ?? 0 })}
          </p>
        </div>
      )}
      <Table testId="audit-table" head={[t('col.n'), t('col.time'), t('col.actor'), t('col.action'), t('col.subject'), t('col.details'), t('col.hash')]}>
        {(data ?? []).map((r) => (
          <tr key={r.seq} className={cx(v && !v.intact && v.brokenAt === r.seq && 'hatch-light')}>
            <td className="font-mono font-bold">{r.seq}</td><td className="whitespace-nowrap font-mono text-small">{fmtDateTime(r.at)}</td>
            <td className="font-mono text-small">{r.actor}</td><td><code className="rounded-md bg-g-100 px-1.5 py-0.5 font-mono text-micro font-semibold">{r.action}</code></td>
            <td className="font-mono text-small">{r.subject}</td><td className="text-small">{r.details}</td>
            <td title={`prev ${r.prevHash}`} className="font-mono text-micro text-g-600">{r.hash.slice(0, 12)}…</td>
          </tr>
        ))}
      </Table>
    </section>
  );
}

export function Wire() {
  const { t } = useI18n();
  const { data } = useLive(() => api.wire());
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section>
      <H1>{t('c.wire.title')}</H1>
      <Table testId="wire-table" head={[t('col.time'), t('col.request'), t('col.status'), t('col.privacy'), '']}>
        {(data ?? []).map((w) => (
          <Fragment key={w.id}>
            <tr>
              <td className="whitespace-nowrap font-mono text-small">{fmtDateTime(w.at)}</td>
              <td><code className="font-mono font-semibold">{w.method} {w.path}</code></td>
              <td><Chip tone={w.status < 300 ? 'grey' : 'hatch'}>{w.status}</Chip></td>
              <td><Chip tone="black">{t('c.wire.ok')}</Chip></td>
              <td className="text-right"><Button size="md" variant="ghost" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? null : w.id)} data-testid={`wire-toggle-${w.id}`}>{open === w.id ? t('c.wire.hide') : t('c.wire.view')}</Button></td>
            </tr>
            {open === w.id && (
              <tr><td colSpan={5} className="bg-g-50"><pre className="max-h-96 overflow-auto rounded-tile bg-ink p-5 font-mono text-small text-white" data-testid="wire-json">{JSON.stringify(w.body, null, 2)}</pre></td></tr>
            )}
          </Fragment>
        ))}
      </Table>
    </section>
  );
}
