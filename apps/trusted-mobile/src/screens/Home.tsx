import { useState } from 'react';
import { ArrowRight, Lock, Loader2 } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents, useNow, type ContactDecision, type HoldBrief } from '@viraam/api';
import { Avatar, Button, Card, CountdownRing, IlloBell, MobileShell, TopBar, cx, fmtDateTime, useGo } from '@viraam/ui';
import { TrustedNav, trusted } from '../store';
import { LimitCard } from './LimitCard';

export function ListeningPill({ status }: { status: string }) {
  const { t } = useI18n();
  const live = status === 'live';
  return (
    <span role="status" data-testid="listening-pill" className={cx('inline-flex min-h-[2.25rem] items-center gap-2 rounded-pill px-3.5 text-micro font-bold', live ? 'bg-white shadow-soft' : 'hatch-light border-[1.5px] border-ink bg-white')}>
      {live ? (
        <span className="relative flex h-2.5 w-2.5"><span className="ping-dot absolute inline-flex h-full w-full rounded-full bg-ink" /><span className="relative h-2.5 w-2.5 rounded-full bg-ink" /></span>
      ) : <Loader2 size={14} className="animate-spin" />}
      {live ? t('t.listening') : t('t.reconnecting')}
    </span>
  );
}

function PendingCard({ h, now }: { h: HoldBrief; now: number }) {
  const { t } = useI18n();
  const go = useGo();
  const left = Math.max(0, Math.ceil((h.expiresAt - now) / 1000));
  return (
    <button type="button" onClick={() => go(`/decide/${h.holdId}`)} data-testid={`pending-card-${h.holdId}`} className="rise on-dark block w-full rounded-card bg-ink p-5 text-left text-white shadow-lift transition-transform active:scale-[0.99]">
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-white px-2.5 py-0.5 text-[0.75rem] font-extrabold text-ink"><Lock size={12} /> HOLD</span>
          <p className="mt-3 font-display text-h2 font-bold">{t('t.card.title', { name: h.requesterName })}</p>
          <p className="mt-2 text-white/85"><span className="font-bold text-white">{t(`band.${h.amountBand}`)}</span> {t(`novelty.${h.payeeNovelty}`)}</p>
        </div>
        <CountdownRing dark total={120} left={left} size={64} label={t('decide.left', { n: left })}><span className="font-bold tabular">{left}</span></CountdownRing>
      </div>
      <span className="mt-4 inline-flex items-center gap-2 font-bold">{t('t.card.tap')} <ArrowRight size={18} /></span>
    </button>
  );
}

export function DecisionRow({ d }: { d: ContactDecision }) {
  const { t } = useI18n();
  const s = trusted.use();
  return (
    <li className="relative pb-5 pl-8 last:pb-0" data-testid={`decision-${d.holdId}`}>
      <span aria-hidden className={cx('absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-ink', d.resolution === 'APPROVED' ? 'bg-white' : 'bg-ink')} />
      <p className="font-mono text-micro font-semibold text-g-600">{fmtDateTime(d.at)}</p>
      <p className="font-semibold">{t(`band.${d.amountBand}`)} · {t(`dec.${d.resolution}`, { name: s.protects })}{d.reported && <> · <span className="hatch-light rounded-md border border-ink px-1.5">{t('dec.reported')}</span></>}</p>
    </li>
  );
}

export function Timeline({ items }: { items: ContactDecision[] }) {
  const { t } = useI18n();
  if (!items.length) return <p className="text-g-600">{t('dec.empty')}</p>;
  return <ol className="relative before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-0.5 before:bg-g-200">{items.map((d) => <DecisionRow key={d.holdId} d={d} />)}</ol>;
}

export function Home() {
  const { t } = useI18n();
  const go = useGo();
  const s = trusted.use();
  const now = useNow();
  const holds = useAsync(() => api.pendingHolds(), []);
  const decisions = useAsync(() => api.contactDecisions(), []);
  const [alert, setAlert] = useState('');
  const status = useLiveEvents((e) => {
    if (e.type === 'hold.created') { setAlert(t('t.alert', { name: e.hold.requesterName })); navigator.vibrate?.(200); }
    holds.reload(); decisions.reload();
  });
  const pending = holds.data ?? [];
  return (
    <MobileShell testId="trusted-home">
      <TopBar left={<Avatar name={s.name} size={44} />} title={t('t.home.title')} right={<Avatar name={s.protects} size={44} />} />
      <main className="flex-1 space-y-5 px-5 pb-8">
        <div>
          <h1 className="font-display text-h1 font-bold" data-testid="trusted-protects">{t('t.home.protect', { name: s.protects })}</h1>
          <div className="mt-3"><ListeningPill status={status} /></div>
        </div>
        <p role="alert" className="sr-only">{alert}</p>
        {pending.length ? (
          <div className="space-y-3" data-testid="pending-list">{pending.map((h) => <PendingCard key={h.holdId} h={h} now={now} />)}</div>
        ) : (
          <Card className="flex flex-col items-center py-8 text-center" data-testid="trusted-empty">
            <IlloBell className="h-28 w-28" />
            <p className="mt-3 font-display text-h3 font-bold">{t('t.empty')}</p>
            <p className="mt-1 text-small text-g-600">{t('t.emptyBody', { name: s.protects })}</p>
            {api.demo && <Button size="md" variant="secondary" className="mt-4" onClick={() => api.demo!.simulate('digital_arrest')} data-testid="trusted-simulate">{t('t.simulate')}</Button>}
          </Card>
        )}
        <LimitCard />
        <Card>
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{t('t.recent')}</h2><button type="button" className="min-h-[2.75rem] px-2 text-small font-bold underline" onClick={() => go('/decisions')}>{t('t.seeAll')}</button></div>
          <Timeline items={(decisions.data ?? []).slice(0, 3)} />
        </Card>
      </main>
      <TrustedNav />
    </MobileShell>
  );
}

export function LimitScreen() {
  const { t } = useI18n();
  return (
    <MobileShell testId="limit-screen">
      <TopBar title={t('nav.limit')} />
      <main className="flex-1 px-5 pb-8"><LimitCard /></main>
      <TrustedNav />
    </MobileShell>
  );
}

export function Decisions() {
  const { t } = useI18n();
  const { data, reload } = useAsync(() => api.contactDecisions(), []);
  useLiveEvents(() => reload());
  return (
    <MobileShell testId="decisions-screen">
      <TopBar title={t('dec.title')} />
      <main className="flex-1 px-5 pb-8"><Card><Timeline items={data ?? []} /></Card></main>
      <TrustedNav />
    </MobileShell>
  );
}
