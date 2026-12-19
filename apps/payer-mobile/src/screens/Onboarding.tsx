import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { StepAddContact, StepChecks, StepConnect, StepPermissions, StepWelcome, useBase, useGo, type ConnectValues } from '@viraam/ui';
import { payer } from '../store';

export function Onboarding() {
  const step = Number(useParams().step ?? 1);
  const go = useGo();
  const { siblings } = useBase();
  const s = payer.use();
  const [role, setRole] = useState<'payer' | 'trusted'>('payer');
  const [values, setValues] = useState<ConnectValues>({ name: s.name, server: s.server, code: '' });
  const [scanned, setScanned] = useState(false);
  const to = (n: number) => go(`/onboarding/${n}`);
  if (step === 2) return <StepChecks onBack={() => to(1)} onNext={() => to(3)} />;
  if (step === 3) return <StepPermissions onBack={() => to(2)} onNext={() => to(4)} />;
  if (step === 4)
    return (
      <StepConnect
        role={role} onRole={setRole} values={values} onChange={setValues} scanned={scanned}
        onScan={() => { setValues((v) => ({ ...v, code: 'ZWBJ-4UGG' })); setScanned(true); }}
        onBack={() => to(3)}
        onConnected={() => { payer.set({ name: values.name, server: values.server }); to(5); }}
        otherRoleHref={role === 'trusted' && siblings.trusted ? `${siblings.trusted}/onboarding/4` : undefined}
      />
    );
  if (step === 5) return <StepAddContact onBack={() => to(4)} onFinish={() => { payer.set({ onboarded: true }); go('/home'); }} />;
  return <StepWelcome onNext={() => to(2)} />;
}
