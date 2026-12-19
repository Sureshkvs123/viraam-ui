import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Volume2, PauseCircle, Gavel } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents, useNow, ApiError, type PaymentDraft } from '@viraam/api';
import { Button, Card, Chip, CountdownRing, IlloPause, MobileShell, PayeeLine, ReasonList, speak, useGo } from '@viraam/ui';
import { routeFor } from '../store';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Deciding() {
  const { t } = useI18n();
  const go = useGo();
  const draft = (useLocation().state as { draft?: PaymentDraft } | null)?.draft;
  const ran = useRef(false);
  useEffect(() => {
    if (!draft) { go('/pay', { replace: true }); return; }
    if (ran.current) return;
    ran.current = true;
    Promise.all([api.createPayment(draft), sleep(1400)])
      .then(([p]) => go(routeFor(p), { replace: true }))
      .catch((e: unknown) => {
        const err = e as ApiError;
        go(err.code === 'RATE_LIMITED' ? `/result/rate?wait=${err.retryAfterS ?? 60}` : err.code === 'UNAUTHORIZED' ? '/result/rejected' : '/result/offline', { replace: true });
      });
  }, [draft, go]);
  return (
    <MobileShell testId="deciding-screen">
      <main className="flex flex-1 flex-col items-center justify-center px-8 text-center" role="status" aria-live="polite">
        <div className="relative mb-10 flex h-56 w-56 items-center justify-center">
          <span aria-hidden className="absolute inset-0 rounded-full border-2 border-dashed border-g-300 spin-slow" />
          <IlloPause className="breathe h-40 w-40" />
        </div>
        <h1 className="font-display text-h1 font-bold">{t('deciding.title')}</h1>
        <p className="mt-2 text-g-600">{t('deciding.body')}</p>
      </main>
    </MobileShell>
  );
}

function usePaymentLive(id: string) {
  const go = useGo();
  const q = useAsync(() => api.getPayment(id), [id]);
  useLiveEvents((e) => { if (e.type === 'payment.upsert' && e.payment.paymentId === id) q.reload(); });
  const p = q.data;
  return { p, go };
}

export function Moment() {
  const { t, lang } = useI18n();
  const { id = '' } = useParams();
  const { p, go } = usePaymentLive(id);
  const now = useNow(250);
  const [busy, setBusy] = useState(false);
  const spoke = useRef(false);
  useEffect(() => {
    if (!p) return;
    if (p.status !== 'COOLING') go(routeFor(p), { replace: true });
    else if (!spoke.current) { spoke.current = true; speak(t('moment.spoken'), lang); }
  }, [p, go, t, lang]);
  if (!p) return <MobileShell><p className="p-8">{t('common.loading')}</p></MobileShell>;
  const left = Math.max(0, Math.ceil((p.createdAt + 15_000 - now) / 1000));
  const act = async (fn: () => Promise<unknown>, to: string) => { setBusy(true); try { await fn(); go(to, { replace: true }); } finally { setBusy(false); } };
  return (
    <MobileShell testId="moment-screen">
      <main className="flex flex-1 flex-col px-6 pb-6 pt-8">
        <Chip tone="outline" icon={<PauseCircle size={16} />} className="self-start">STEP UP</Chip>
        <h1 className="mt-5 font-display text-display font-bold">{t('moment.title')}</h1>
        <p className="mt-3 font-display text-h2 italic text-g-700" data-testid="moment-spoken">“{t('moment.spoken')}”</p>
        <div className="my-7 flex items-center gap-5">
          <CountdownRing total={15} left={left} label={t('moment.wait', { n: left })} size={120}>
            <span className="font-display text-[2.5rem] font-bold tabular" data-testid="moment-countdown">{left}</span>
          </CountdownRing>
          <PayeeLine paise={p.amountPaise} name={p.payeeName} vpa={p.payeeVpa} />
        </div>
        <Card>
          <h2 className="mb-3 font-bold">{t('moment.reasons')}</h2>
          <ReasonList p={p} testId="moment-reasons" />
        </Card>
        <div className="mt-auto space-y-3 pt-6">
          <Button full disabled={left > 0 || busy} onClick={() => act(() => api.confirmPayment(id), `/sent/${id}`)} data-testid="moment-continue">
            {left > 0 ? t('moment.wait', { n: left }) : t('moment.continue')}
          </Button>
          <Button full variant="secondary" disabled={busy} onClick={() => act(() => api.cancelPayment(id), `/stopped/${id}`)} data-testid="moment-cancel">{t('moment.cancel')}</Button>
          <Button full variant="ghost" icon={<Volume2 size={20} />} onClick={() => speak(t('moment.spoken'), lang)} data-testid="moment-read-aloud">{t('common.readAloud')}</Button>
        </div>
      </main>
    </MobileShell>
  );
}

export function Paused() {
  const { t, lang } = useI18n();
  const { id = '' } = useParams();
  const { p, go } = usePaymentLive(id);
  const now = useNow(500);
  const spoke = useRef(false);
  const contact = p?.hold?.contactName ?? 'Ravi';
  useEffect(() => {
    if (!p) return;
    if (p.status !== 'AWAITING_CONTACT') go(routeFor(p), { replace: true });
    else if (!spoke.current) { spoke.current = true; speak(t('paused.announce', { name: contact }), lang); }
  }, [p, go, t, lang, contact]);
  if (!p?.hold) return <MobileShell dark><p className="p-8">{t('common.loading')}</p></MobileShell>;
  const left = Math.max(0, Math.ceil((p.hold.expiresAt - now) / 1000));
  return (
    <MobileShell dark testId="paused-screen">
      <p role="alert" className="sr-only">{t('paused.announce', { name: contact })}</p>
      <main className="flex flex-1 flex-col px-6 pb-6 pt-8">
        <Chip tone="ghost" icon={<PauseCircle size={16} />} className="self-start">{t('paused.badge')} · HOLD</Chip>
        <h1 className="mt-6 font-display text-[2.6rem] font-bold leading-[1.05]" data-testid="paused-headline">{t('paused.headline')}</h1>
        <p className="mt-4 text-h3 text-white/80">{t('paused.asked', { name: contact })}</p>
        <div className="mt-6 flex items-center gap-4">
          <CountdownRing dark total={120} left={left} size={84} label={t('paused.waiting', { name: contact, n: left })}>
            <span className="font-display text-h2 font-bold tabular">{left}</span>
          </CountdownRing>
          <p className="font-semibold" data-testid="paused-countdown">{t('paused.waiting', { name: contact, n: left })}</p>
        </div>
        <div className="mt-6 rounded-card border border-white/15 p-5"><PayeeLine dark paise={p.amountPaise} name={p.payeeName} vpa={p.payeeVpa} /></div>
        <section className="mt-6">
          <h2 className="mb-3 text-h3 font-bold">{t('paused.why')}</h2>
          <ReasonList p={p} dark testId="paused-reasons" />
        </section>
        <Card className="mt-6 flex gap-4 bg-white text-ink" data-testid="paused-fact-card">
          <Gavel size={28} className="shrink-0" aria-hidden />
          <p className="font-semibold">{t('paused.fact')}</p>
        </Card>
        <div className="mt-auto space-y-3 pt-6">
          <Button full variant="inverse" icon={<Volume2 size={20} />} onClick={() => speak(t('paused.announce', { name: contact }), lang)} data-testid="paused-read-aloud">{t('common.readAloud')}</Button>
          <Button full variant="inverseOutline" onClick={async () => { await api.cancelPayment(id); go(`/stopped/${id}`, { replace: true }); }} data-testid="paused-cancel">{t('paused.cancel')}</Button>
        </div>
      </main>
    </MobileShell>
  );
}
