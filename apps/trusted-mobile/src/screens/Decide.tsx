import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, EyeOff, Phone, Ban, LogOut } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents, useNow } from '@viraam/api';
import { Button, Card, CountdownRing, IconButton, IlloHands, KeyCard, LangSwitch, MobileShell, ReasonList, Section, ServerTest, TopBar, buttonClass, useGo } from '@viraam/ui';
import { TrustedNav, trusted } from '../store';

export function Decide() {
  const { t } = useI18n();
  const go = useGo();
  const { holdId = '' } = useParams();
  const { data: h, reload } = useAsync(() => api.getHold(holdId), [holdId]);
  useLiveEvents((e) => { if (e.type === 'hold.resolved' && e.hold.holdId === holdId) reload(); });
  const now = useNow();
  const [busy, setBusy] = useState(false);
  if (!h) return <MobileShell><p className="p-8">{t('common.loading')}</p></MobileShell>;
  const left = Math.max(0, Math.ceil((h.expiresAt - now) / 1000));
  const act = async (decision: 'APPROVE' | 'DENY', report = false) => {
    setBusy(true);
    try { await api.resolveHold(holdId, decision, { report }); go(`/done/${holdId}?r=${decision === 'APPROVE' ? 'approved' : report ? 'reported' : 'denied'}`, { replace: true }); }
    catch { reload(); } finally { setBusy(false); }
  };
  return (
    <MobileShell testId="decide-screen">
      <TopBar left={<IconButton label={t('common.back')} onClick={() => go('/home')}><ArrowLeft size={22} /></IconButton>} />
      <main className="flex flex-1 flex-col px-5 pb-6">
        <h1 className="font-display text-h1 font-bold" data-testid="decide-title">{t('decide.title', { name: h.requesterName })}</h1>
        {h.resolution ? (
          <Card className="mt-5" data-testid="decide-answered"><p className="font-semibold">{t('decide.answered')}</p><p className="font-mono text-small">{h.resolution}</p></Card>
        ) : (
          <>
            <Card dark className="mt-5 flex items-center gap-4">
              <div className="flex-1">
                <p className="text-micro font-semibold uppercase tracking-wider text-white/60">{t('decide.amount')}</p>
                <p className="mt-1 font-display text-h2 font-bold" data-testid="decide-band">{t(`band.${h.amountBand}`)}</p>
                <p className="mt-1 text-small text-white/80">{t(`novelty.${h.payeeNovelty}`)}</p>
              </div>
              <CountdownRing dark total={120} left={left} size={92} label={t('decide.left', { n: left })}>
                <span className="font-display text-h2 font-bold tabular" data-testid="decide-countdown">{left}</span><span className="block text-[0.7rem] text-white/70">s</span>
              </CountdownRing>
            </Card>
            <Card className="mt-4"><h2 className="mb-3 font-bold">{t('decide.why')}</h2><ReasonList p={h} testId="decide-reasons" /></Card>
            <Card className="mt-4 flex gap-4 border-2 border-ink shadow-none">
              <Phone size={26} className="shrink-0" aria-hidden />
              <div><p className="font-bold">{t('decide.advice', { name: h.requesterName })}</p><p className="mt-1 text-small text-g-700">{t('decide.adviceBody')}</p></div>
            </Card>
            <div className="mt-6 space-y-3">
              <Button full disabled={busy} icon={<Ban size={20} />} onClick={() => act('DENY')} data-testid="decide-deny">{t('decide.deny')}</Button>
              <Button full variant="secondary" disabled={busy} onClick={() => act('DENY', true)} data-testid="decide-report">{t('decide.report')}</Button>
              <Button full variant="ghost" disabled={busy} icon={<Check size={20} />} onClick={() => act('APPROVE')} data-testid="decide-approve">{t('decide.approve')}</Button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 text-small font-semibold text-g-600"><EyeOff size={16} /> {t('decide.privacy')}</p>
          </>
        )}
      </main>
    </MobileShell>
  );
}

export function Done() {
  const { t } = useI18n();
  const go = useGo();
  const [qs] = useSearchParams();
  const r = qs.get('r') ?? 'denied';
  return (
    <MobileShell testId="done-screen">
      <main className="flex flex-1 flex-col px-6 pb-6 pt-10">
        <Card dark className="rise relative overflow-hidden p-6">
          <IlloHands className="absolute -right-6 -top-6 h-36 w-36 text-white/25" />
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink">{r === 'approved' ? <Check size={32} strokeWidth={3} /> : <Ban size={30} />}</span>
          <h1 className="relative mt-5 font-display text-[2.2rem] font-bold leading-[1.08]" data-testid="done-title">{t(`done.${r}`)}</h1>
        </Card>
        <div className="mt-auto space-y-3 pt-8">
          <a href="tel:1930" className={buttonClass('primary')} data-testid="done-call-1930"><Phone size={20} /> {t('common.call1930')}</a>
          <Button full variant="secondary" onClick={() => go('/home')} data-testid="done-home">{t('done.home')}</Button>
        </div>
      </main>
    </MobileShell>
  );
}

export function Settings() {
  const { t } = useI18n();
  const go = useGo();
  const s = trusted.use();
  return (
    <MobileShell testId="trusted-settings">
      <TopBar title={t('settings.title')} />
      <main className="flex-1 space-y-4 px-5 pb-8">
        <Section title={t('common.language')}><LangSwitch /></Section>
        <Section title={t('settings.server')}><ServerTest server={s.server} onSave={(server) => trusted.set({ server })} /></Section>
        <KeyCard keyId={s.keyId} onRotate={async () => { const k = await api.rotateKey(s.deviceId); trusted.set({ keyId: k.keyId }); }} />
        <Button full variant="ghost" icon={<LogOut size={20} />} onClick={() => { trusted.set({ onboarded: false }); go('/onboarding/1'); }} data-testid="trusted-disconnect">{t('settings.disconnect')}</Button>
      </main>
      <TrustedNav />
    </MobileShell>
  );
}
