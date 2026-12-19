import { useEffect, useState } from 'react';
import { ArrowLeft, QrCode, RotateCcw, LogOut } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, type Invite as InviteT } from '@viraam/api';
import { Button, Card, IconButton, InviteCard, KeyCard, LangSwitch, MobileShell, Section, Segmented, ServerTest, Toggle, TopBar, useGo } from '@viraam/ui';
import { payer } from '../store';
import { PayerNav } from '../nav';

export function Settings() {
  const { t } = useI18n();
  const go = useGo();
  const s = payer.use();
  const [reset, setReset] = useState(false);
  return (
    <MobileShell testId="settings-screen">
      <TopBar title={t('settings.title')} />
      <main className="flex-1 space-y-4 px-5 pb-8">
        <Section title={t('common.language')}><LangSwitch /></Section>
        <Section title={t('settings.server')}><ServerTest server={s.server} onSave={(server) => payer.set({ server })} /></Section>
        <Section title={t('settings.threshold')}>
          <Segmented full label={t('settings.threshold')} value={String(s.threshold)} onChange={(v) => payer.set({ threshold: Number(v) })} testId="settings-threshold"
            options={[{ value: '20', label: t('settings.th20') }, { value: '120', label: t('settings.th120') }, { value: '1800', label: t('settings.th1800') }]} />
        </Section>
        <Card className="space-y-2">
          <Toggle label={t('settings.recognise')} description={t('settings.recogniseBody')} checked={s.recognise} onChange={(recognise) => payer.set({ recognise })} testId="settings-recognise" />
          <Toggle label={t('settings.model')} description={t('settings.modelBody')} checked={s.model} onChange={(model) => payer.set({ model })} testId="settings-model" />
        </Card>
        <KeyCard keyId={s.keyId} onRotate={async () => { const k = await api.rotateKey(s.deviceId); payer.set({ keyId: k.keyId }); }} />
        <div className="grid gap-3">
          <Button full variant="secondary" icon={<QrCode size={20} />} onClick={() => go('/invite')} data-testid="settings-invite">{t('settings.invite')}</Button>
          <Button full variant="ghost" icon={<RotateCcw size={20} />} onClick={async () => { await api.demo?.reset(); setReset(true); }} data-testid="settings-reset">{reset ? t('settings.resetDone') : t('settings.reset')}</Button>
          <Button full variant="ghost" icon={<LogOut size={20} />} onClick={() => { payer.set({ onboarded: false }); go('/onboarding/1'); }} data-testid="settings-disconnect">{t('settings.disconnect')}</Button>
        </div>
      </main>
      <PayerNav />
    </MobileShell>
  );
}

export function Invite() {
  const { t } = useI18n();
  const go = useGo();
  const s = payer.use();
  const [invite, setInvite] = useState<InviteT | null>(null);
  useEffect(() => { api.issueInvite('CONTACT').then(setInvite); }, []);
  return (
    <MobileShell testId="invite-screen">
      <TopBar left={<IconButton label={t('common.back')} onClick={() => go('/settings')}><ArrowLeft size={22} /></IconButton>} title={t('settings.invite')} />
      <main className="flex-1 px-5 pb-8">{invite ? <InviteCard name={s.contactName} invite={invite} /> : <p>{t('common.loading')}</p>}</main>
    </MobileShell>
  );
}
