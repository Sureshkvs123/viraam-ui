import { Check, KeyRound, Smartphone, X, Send, Receipt } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents, useNow, type PaymentRecord } from '@viraam/api';
import { Button, Card, Chip, CountdownRing, EvidenceChip, FlagChip, IlloBell, Money, OutcomeBadge, RiskBars, cx, displayOutcome, fmtTime } from '@viraam/ui';
import { useRole } from './session';

const CHECKS = ['schema', 'keyKnown', 'signature', 'fresh', 'binding', 'nonceUnused'] as const;

function Label({ children }: { children: string }) {
  return <h3 className="mb-2 text-micro font-bold uppercase tracking-wider text-g-500">{children}</h3>;
}

export function DecisionCard({ p, now }: { p: PaymentRecord; now: number }) {
  const { t } = useI18n();
  const role = useRole();
  const holdLeft = p.hold && p.status === 'AWAITING_CONTACT' ? Math.max(0, Math.ceil((p.hold.expiresAt - now) / 1000)) : null;
  const r = p.bankRisk;
  return (
    <Card className={cx('rise p-6', p.outcome === 'HOLD' && p.status === 'AWAITING_CONTACT' && 'ring-4 ring-ink')} data-testid={`decision-card-${p.paymentId}`}>
      <div className="flex flex-wrap items-start gap-4">
        <OutcomeBadge outcome={displayOutcome(p)} size="lg" testId="decision-outcome" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <Money paise={p.amountPaise} className="font-display text-h2 font-bold md:text-[2rem]" />
            <span className="text-h3 font-semibold">→ {p.payeeName}</span>
            <code className="break-all font-mono text-small text-g-600">{p.payeeVpa}</code>
          </p>
          <p className="mt-1 text-small text-g-700" data-testid="decision-status">
            <span className="font-mono font-semibold">{p.status}</span> · {p.statusDetail}
          </p>
        </div>
        <div className="w-full sm:w-auto sm:text-right">
          <p className="font-mono text-small font-semibold">{fmtTime(p.createdAt)}</p>
          <p className="flex items-center gap-1.5 font-mono sm:justify-end text-micro text-g-600"><Smartphone size={14} /> {p.deviceId ?? '—'}</p>
        </div>
        {holdLeft !== null && (
          <CountdownRing total={120} left={holdLeft} size={72} label={t('c.expires', { n: holdLeft })}>
            <span className="font-display text-h3 font-bold tabular" data-testid="decision-countdown">{holdLeft}</span>
          </CountdownRing>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div>
          <Label>{t('c.evidence')}</Label>
          <div className="flex flex-wrap gap-2">
            {(p.flags ?? []).map((f) => <FlagChip key={f} code={f} label={t(`flag.${f}`)} />)}
            {p.evidence.map((e) => <EvidenceChip key={e} code={e} label={t(`ev.${e}`)} />)}
            {!p.evidence.length && !(p.flags ?? []).length && <span className="text-small text-g-500">—</span>}
          </div>
          {p.matchedRule && (
            <div className="mt-4">
              <Label>{t('c.rule')}</Label>
              <p className="text-small"><code className="mr-2 rounded-md bg-g-100 px-1.5 py-0.5 font-mono font-semibold">{p.matchedRule.id}</code>{p.matchedRule.description}</p>
            </div>
          )}
        </div>
        <div>
          <Label>{t('c.risk')}</Label>
          {r ? (
            <>
              <RiskBars rows={[
                { label: t('c.device'), value: r.deviceRisk, tone: 'grey' },
                { label: t('c.rules'), value: r.rules, tone: 'hatch' },
                { label: t('c.model'), value: r.model, tone: 'grey' },
                { label: t('c.final'), value: r.final, tone: 'ink' },
              ]} />
              <Label>{t('c.reasons')}</Label>
              <ol className="space-y-1">
                {r.topContributors.map((c) => (
                  <li key={c.factor} className="flex justify-between gap-3 text-small"><span>{t(`ev.${c.factor}`)}</span><span className="font-mono font-bold">+{c.points.toFixed(1)}</span></li>
                ))}
                {!r.topContributors.length && <li className="text-small text-g-500">—</li>}
              </ol>
            </>
          ) : <p className="text-small text-g-500">—</p>}
        </div>
        <div>
          <Label>{t('c.checks')}</Label>
          <ul className="space-y-1.5">
            {CHECKS.map((k) => {
              const ok = p.checks?.[k];
              return (
                <li key={k} className={cx('flex items-center gap-2.5 text-small', ok === false && 'font-bold')} data-testid={`check-${k}`}>
                  <span className={cx('flex h-5 w-5 items-center justify-center rounded-full', ok ? 'bg-ink text-white' : ok === false ? 'hatch border-2 border-ink' : 'border border-dashed border-g-400')}>
                    {ok ? <Check size={12} strokeWidth={3.5} /> : ok === false ? <X size={12} strokeWidth={3.5} /> : null}
                  </span>
                  {t(`check.${k}`)}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 space-y-1.5 text-small">
            {p.hold?.ackedAt && <p className="flex items-center gap-2"><Send size={15} /> {t('c.push', { s: ((p.hold.ackedAt - p.hold.createdAt) / 1000).toFixed(2) })}</p>}
            {p.rail && <p className="flex items-center gap-2"><Receipt size={15} /> {t('c.txn')}: <code className="font-mono font-semibold" data-testid="decision-txn">{p.rail.sandboxTxnId}</code></p>}
            {p.keyId && <p className="flex items-center gap-2"><KeyRound size={15} /> {t('c.key')}: <code className="font-mono">{p.keyId}</code> <Chip tone="black">{p.keyStorage}</Chip></p>}
          </div>
        </div>
      </div>
      {holdLeft !== null && role === 'analyst' && (
        <div className="mt-5 flex justify-end">
          <Button size="md" onClick={() => api.resolveHold(p.hold!.holdId, 'DENY', { actor: 'ANALYST' })} data-testid="deny-hold-button">{t('c.denyHold')}</Button>
        </div>
      )}
    </Card>
  );
}

export function Live() {
  const { t } = useI18n();
  const now = useNow();
  const { data, reload } = useAsync(() => api.listPayments(), []);
  useLiveEvents(() => reload());
  const items = (data ?? []).slice(0, 25);
  return (
    <section aria-labelledby="live-h">
      <h1 id="live-h" className="mb-4 font-display text-h1 font-bold">{t('c.nav.live')}</h1>
      <div aria-live="polite" className="space-y-5" data-testid="live-stream">
        {items.length ? items.map((p) => <DecisionCard key={p.paymentId} p={p} now={now} />) : (
          <Card className="flex items-center gap-6 p-10"><IlloBell className="h-24 w-24" /><p className="text-h3 font-semibold">{t('c.empty')}</p></Card>
        )}
      </div>
    </section>
  );
}
