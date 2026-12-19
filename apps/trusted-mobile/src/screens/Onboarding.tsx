import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { DEMO_SERVER } from '@viraam/api';
import { Button, IconButton, MobileShell, StepChecks, StepConnect, StepPermissions, StepTrustedDone, StepWelcome, useBase, useGo, type ConnectValues } from '@viraam/ui';
import { trusted } from '../store';

export function Onboarding() {
  const step = Number(useParams().step ?? 1);
  const [qs] = useSearchParams();
  const scanned = qs.get('scanned') === '1';
  const go = useGo();
  const { siblings } = useBase();
  const s = trusted.use();
  const [role, setRole] = useState<'payer' | 'trusted'>('trusted');
  const [values, setValues] = useState<ConnectValues>(() => ({ name: s.name, server: scanned ? DEMO_SERVER : '', code: scanned ? 'ZWBJ-4UGG' : '' }));
  const to = (n: number) => go(`/onboarding/${n}`);
  if (step === 2) return <StepChecks onBack={() => to(1)} onNext={() => to(3)} />;
  if (step === 3) return <StepPermissions onBack={() => to(2)} onNext={() => to(4)} />;
  if (step === 4)
    return (
      <StepConnect role={role} onRole={setRole} values={values} onChange={setValues} scanned={scanned} onScan={() => go('/scan')} onBack={() => to(3)}
        onConnected={() => { trusted.set({ name: values.name, server: values.server }); to(5); }}
        otherRoleHref={role === 'payer' && siblings.payer ? `${siblings.payer}/onboarding/4` : undefined} />
    );
  if (step === 5) return <StepTrustedDone protects={s.protects} onBack={() => to(4)} onFinish={() => { trusted.set({ onboarded: true }); go('/home'); }} />;
  return <StepWelcome onNext={() => to(2)} />;
}

export function Scan() {
  const { t } = useI18n();
  const go = useGo();
  const s = trusted.use();
  return (
    <MobileShell dark testId="scan-screen">
      <div className="flex items-center gap-3 px-5 pt-5">
        <IconButton tone="dark" label={t('common.back')} onClick={() => go('/onboarding/4')}><ArrowLeft size={22} /></IconButton>
        <h1 className="text-h3 font-bold">{t('scan.title')}</h1>
      </div>
      <main className="flex flex-1 flex-col items-center justify-center px-8">
        <div className="relative h-64 w-64" role="img" aria-label={t('scan.hint', { name: s.protects })}>
          {['left-0 top-0 border-l-4 border-t-4 rounded-tl-3xl', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-3xl', 'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-3xl', 'right-0 bottom-0 border-r-4 border-b-4 rounded-br-3xl'].map((c) => (
            <span key={c} aria-hidden className={`absolute h-14 w-14 border-white ${c}`} />
          ))}
          <span aria-hidden className="scanline absolute inset-x-4 top-4 h-0.5 rounded-full bg-white/80" />
          <span aria-hidden className="hatch-white absolute inset-8 rounded-2xl opacity-20" />
        </div>
        <p className="mt-8 text-center text-h3 text-white/85">{t('scan.hint', { name: s.protects })}</p>
      </main>
      <div className="px-6 pb-8"><Button full variant="inverse" onClick={() => go('/onboarding/4?scanned=1')} data-testid="simulate-scan-button">{t('scan.simulate')}</Button></div>
    </MobileShell>
  );
}
