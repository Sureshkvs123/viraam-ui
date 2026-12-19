import { useState, type ReactNode } from 'react';
import { ArrowLeft, Bell, Check, EyeOff, Phone, QrCode, Send, ShieldCheck, Smartphone, Users } from 'lucide-react';
import { useI18n, LANGS } from '@viraam/i18n';
import { api } from '@viraam/api';
import { Button, Card, Dots, Field, IconButton, PosterTitle, StepPill, cx } from './primitives';
import { MobileShell } from './shell';
import { Doodles, IlloCoins, IlloHands, IlloPhone, IlloShield } from './illustrations';
import { QR } from './qr';

export function OnboardingFrame({ step, total = 5, onBack, hero, title, children, footer, testId }: {
  step: number; total?: number; onBack?: () => void; hero?: ReactNode; title: string; children?: ReactNode; footer?: ReactNode; testId?: string;
}) {
  const { t } = useI18n();
  return (
    <MobileShell testId={testId}>
      <div className="flex items-center justify-between px-5 pt-5">
        {onBack ? <IconButton label={t('common.back')} onClick={onBack} data-testid="onboarding-back"><ArrowLeft size={22} /></IconButton> : <span className="w-12" />}
        <StepPill>{t('common.step', { n: step, total })}</StepPill>
        <span className="w-12" />
      </div>
      <main className="relative flex flex-1 flex-col px-6 pb-6 pt-4">
        {hero && <div className="rise">{hero}</div>}
        <h1 className="mt-6 font-display text-h1 font-bold">{title}</h1>
        <div className="mt-4 flex-1">{children}</div>
        <div className="mt-6 space-y-3">
          {footer}
          <div className="flex justify-center pt-2"><Dots n={step} total={total} label={t('common.step', { n: step, total })} /></div>
        </div>
      </main>
    </MobileShell>
  );
}

export function PosterHero({ words, illo }: { words: string; illo: ReactNode }) {
  return (
    <div className="relative flex items-end justify-between gap-2 overflow-hidden rounded-card bg-white p-5 shadow-soft">
      <Doodles className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 text-g-300" />
      <PosterTitle words={words} className="relative text-[2.1rem]" />
      <div className="relative h-32 w-32 shrink-0">{illo}</div>
    </div>
  );
}

export function StepWelcome({ onNext }: { onNext: () => void }) {
  const { t, lang, setLang } = useI18n();
  return (
    <OnboardingFrame step={1} testId="onboarding-step-1" hero={<PosterHero words={t('hero.welcome')} illo={<IlloPhone />} />} title={t('ob.welcome.title')}
      footer={<Button full onClick={onNext} data-testid="onboarding-next">{t('common.continue')}</Button>}>
      <p className="text-g-700">{t('ob.welcome.body')}</p>
      <h2 className="mb-3 mt-6 font-bold">{t('ob.welcome.choose')}</h2>
      <div role="radiogroup" aria-label={t('ob.welcome.choose')} className="grid gap-2.5">
        {LANGS.map((l) => (
          <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} onClick={() => setLang(l.code)} data-testid={`onboarding-lang-${l.code}`}
            className={cx('flex min-h-[3.75rem] items-center justify-between rounded-tile px-5 text-left text-h3 font-semibold transition-colors', lang === l.code ? 'bg-ink text-white' : 'bg-white shadow-soft')}>
            <span>{l.native}<span className={cx('ml-2 text-small font-medium', lang === l.code ? 'text-white/60' : 'text-g-500')}>{l.english}</span></span>
            {lang === l.code && <Check size={22} />}
          </button>
        ))}
      </div>
    </OnboardingFrame>
  );
}

export function StepChecks({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { t } = useI18n();
  return (
    <OnboardingFrame step={2} onBack={onBack} testId="onboarding-step-2" hero={<PosterHero words={t('hero.checks')} illo={<IlloShield />} />} title={t('ob.checks.title')}
      footer={<Button full onClick={onNext} data-testid="onboarding-agree">{t('ob.checks.agree')}</Button>}>
      <div className="grid gap-3">
        <Card data-testid="shared-with-bank-card">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Send size={18} /> {t('ob.checks.shared')}</h2>
          <ul className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => <li key={i} className="flex gap-3 text-small"><Check size={18} className="mt-0.5 shrink-0" strokeWidth={2.6} /><span>{t(`ob.checks.shared${i}`)}</span></li>)}
          </ul>
        </Card>
        <Card dark data-testid="never-shared-card">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><EyeOff size={18} /> {t('ob.checks.never')}</h2>
          <ul className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => <li key={i} className="flex gap-3 text-small text-white/90"><span aria-hidden className="mt-2 h-1.5 w-3 shrink-0 rounded-full bg-white/60" /><span>{t(`ob.checks.never${i}`)}</span></li>)}
          </ul>
        </Card>
      </div>
    </OnboardingFrame>
  );
}

export function StepPermissions({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { t } = useI18n();
  const [ok, setOk] = useState({ calls: false, notif: false });
  const allowNotif = async () => {
    try { if ('Notification' in window) await Notification.requestPermission(); } catch { /* demo */ }
    setOk((s) => ({ ...s, notif: true }));
  };
  const row = (key: 'calls' | 'notif', Icon: typeof Phone, onAllow: () => void) => (
    <Card className="flex items-start gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-g-100"><Icon size={22} /></span>
      <div className="flex-1">
        <h2 className="font-bold">{t(key === 'calls' ? 'ob.perm.calls' : 'ob.perm.notif')}</h2>
        <p className="mb-3 text-small text-g-600">{t(key === 'calls' ? 'ob.perm.callsBody' : 'ob.perm.notifBody')}</p>
        <Button size="md" variant={ok[key] ? 'ghost' : 'primary'} onClick={onAllow} disabled={ok[key]} data-testid={`permission-${key}-allow`} icon={ok[key] ? <Check size={18} /> : undefined}>
          {ok[key] ? t('ob.perm.allowed') : t('ob.perm.allow')}
        </Button>
      </div>
    </Card>
  );
  return (
    <OnboardingFrame step={3} onBack={onBack} testId="onboarding-step-3" hero={<PosterHero words={t('hero.perm')} illo={<IlloCoins />} />} title={t('ob.perm.title')}
      footer={<Button full onClick={onNext} disabled={!ok.calls || !ok.notif} data-testid="onboarding-next">{t('common.continue')}</Button>}>
      <div className="grid gap-3">
        {row('calls', Phone, () => setOk((s) => ({ ...s, calls: true })))}
        {row('notif', Bell, allowNotif)}
      </div>
    </OnboardingFrame>
  );
}

export interface ConnectValues { name: string; server: string; code: string }

export function StepConnect({ role, onRole, values, onChange, onScan, scanned, onConnected, onBack, otherRoleHref }: {
  role: 'payer' | 'trusted'; onRole: (r: 'payer' | 'trusted') => void; values: ConnectValues; onChange: (v: ConnectValues) => void;
  onScan: () => void; scanned?: boolean; onConnected: () => void; onBack: () => void; otherRoleHref?: string;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const leadWithScan = role === 'trusted';
  const connect = async () => {
    setBusy(true); setErr('');
    try { await api.health(); onConnected(); } catch { setErr(t('ob.connect.failed')); } finally { setBusy(false); }
  };
  const roleTile = (r: 'payer' | 'trusted', Icon: typeof Smartphone, label: string) => (
    <button type="button" role="radio" aria-checked={role === r} onClick={() => onRole(r)} data-testid={`role-${r}`}
      className={cx('flex min-h-[6rem] flex-col items-start justify-between rounded-tile p-4 text-left font-semibold transition-colors', role === r ? 'bg-ink text-white' : 'bg-white shadow-soft')}>
      <Icon size={22} />{label}
    </button>
  );
  const scanBtn = <Button full variant={leadWithScan ? 'primary' : 'secondary'} icon={<QrCode size={22} />} onClick={onScan} data-testid="scan-qr-button">{t('ob.connect.scan')}</Button>;
  return (
    <OnboardingFrame step={4} onBack={onBack} testId="onboarding-step-4" hero={<PosterHero words={t('hero.connect')} illo={<IlloPhone />} />} title={t('ob.connect.title')}
      footer={<Button full onClick={connect} disabled={busy || !values.name || !values.server || !values.code} data-testid="connect-button">{busy ? t('ob.connect.connecting') : t('ob.connect.connect')}</Button>}>
      <h2 className="mb-2 text-small font-semibold text-g-700">{t('ob.connect.role')}</h2>
      <div role="radiogroup" aria-label={t('ob.connect.role')} className="mb-4 grid grid-cols-2 gap-2.5">
        {roleTile('payer', Smartphone, t('ob.connect.rolePayer'))}
        {roleTile('trusted', Users, t('ob.connect.roleTrusted'))}
      </div>
      {otherRoleHref && (
        <a href={otherRoleHref} className="mb-4 flex min-h-[3rem] items-center justify-center rounded-tile border-2 border-dashed border-g-400 text-small font-semibold" data-testid="open-other-role">
          {t('ob.connect.otherApp', { role: t(role === 'trusted' ? 'ob.connect.roleTrusted' : 'ob.connect.rolePayer') })}
        </a>
      )}
      {leadWithScan && <div className="mb-3">{scanBtn}</div>}
      {scanned && <p role="status" className="mb-3 flex items-center gap-2 rounded-tile bg-g-100 px-4 py-3 text-small font-semibold" data-testid="qr-scanned-line"><Check size={18} /> {t('ob.connect.scanned')}</p>}
      {leadWithScan && <p className="mb-3 text-center text-micro font-semibold uppercase tracking-wider text-g-500">{t('ob.connect.orType')}</p>}
      <div className="grid gap-3">
        <Field label={t('ob.connect.name')} value={values.name} onChange={(e) => onChange({ ...values, name: e.target.value })} data-testid="connect-name-input" autoComplete="off" />
        <Field label={t('ob.connect.server')} value={values.server} onChange={(e) => onChange({ ...values, server: e.target.value })} data-testid="connect-server-input" inputMode="url" className="font-mono" />
        <Field label={t('ob.connect.code')} value={values.code} onChange={(e) => onChange({ ...values, code: e.target.value.toUpperCase() })} data-testid="connect-code-input" placeholder="ABCD-1234" />
      </div>
      {err && <p role="alert" className="mt-3 font-bold">✕ {err}</p>}
      {!leadWithScan && <div className="mt-4">{scanBtn}</div>}
    </OnboardingFrame>
  );
}

export function InviteCard({ name, invite }: { name: string; invite: { code: string; qrPayload: string } }) {
  const { t } = useI18n();
  return (
    <Card className="rise flex flex-col items-center text-center" data-testid="invite-card">
      <p className="mb-4 font-display text-h2 font-bold">{t('ob.contact.ask', { name })}</p>
      <div className="rounded-tile bg-white p-2 shadow-inset"><QR value={invite.qrPayload} label={t('ob.contact.ask', { name })} testId="invite-qr" /></div>
      <p className="mt-4 text-micro font-semibold uppercase tracking-wider text-g-500">{t('ob.contact.code')}</p>
      <p className="font-mono text-[2rem] font-semibold tracking-[0.12em]" data-testid="invite-code">{invite.code}</p>
    </Card>
  );
}

export function StepAddContact({ onBack, onFinish }: { onBack: () => void; onFinish: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState('Ravi');
  const [invite, setInvite] = useState<{ code: string; qrPayload: string } | null>(null);
  return (
    <OnboardingFrame step={5} onBack={onBack} testId="onboarding-step-5" hero={invite ? undefined : <PosterHero words={t('hero.contact')} illo={<IlloHands />} />} title={t('ob.contact.title')}
      footer={invite ? <Button full onClick={onFinish} data-testid="onboarding-finish">{t('ob.contact.finish')}</Button>
        : <Button full disabled={!name} onClick={async () => setInvite(await api.issueInvite('CONTACT'))} data-testid="create-invite-button">{t('ob.contact.create')}</Button>}>
      {invite ? <InviteCard name={name} invite={invite} /> : (
        <>
          <p className="mb-4 text-g-700">{t('ob.contact.body')}</p>
          <Field label={t('ob.contact.name')} value={name} onChange={(e) => setName(e.target.value)} data-testid="contact-name-input" />
        </>
      )}
    </OnboardingFrame>
  );
}

export function StepTrustedDone({ onBack, onFinish, protects }: { onBack: () => void; onFinish: () => void; protects: string }) {
  const { t } = useI18n();
  return (
    <OnboardingFrame step={5} onBack={onBack} testId="onboarding-step-5" hero={<PosterHero words={t('hero.contact')} illo={<IlloHands />} />} title={t('ob.trusted.title')}
      footer={<Button full onClick={onFinish} data-testid="onboarding-finish">{t('ob.contact.finish')}</Button>}>
      <Card dark className="flex items-center gap-4">
        <ShieldCheck size={36} className="shrink-0" />
        <p>{t('ob.trusted.body', { name: protects })}</p>
      </Card>
    </OnboardingFrame>
  );
}
