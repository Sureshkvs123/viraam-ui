import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, X } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { PAYEES, type PaymentDraft } from '@viraam/api';
import { AmountDisplay, Avatar, AvatarRow, Button, Card, Field, IconButton, Keypad, MobileShell, TopBar, applyKey, formatINR, rupeesToPaise, useGo } from '@viraam/ui';
import { deviceContext, payer } from '../store';
import { PayerNav } from '../nav';

export function Pay() {
  const { t } = useI18n();
  const go = useGo();
  const st = payer.use();
  const [params] = useSearchParams();
  const vpa = params.get('vpa') ?? PAYEES[0].vpa;
  const known = PAYEES.find((p) => p.vpa === vpa);
  const name = params.get('name') ?? known?.name ?? vpa;
  const [amt, setAmt] = useState(params.get('amt') ?? '500');
  const [picking, setPicking] = useState(false);
  const paise = rupeesToPaise(amt);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (/^[0-9.]$/.test(e.key)) setAmt((a) => applyKey(a, e.key));
      if (e.key === 'Backspace') setAmt((a) => applyKey(a, 'back'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pay = () => {
    const draft: PaymentDraft = {
      deviceId: st.deviceId, payeeName: name, payeeVpa: vpa, amountPaise: paise, context: deviceContext(st),
      longCallThresholdSec: st.threshold, recogniseContacts: st.recognise, modelOn: st.model,
    };
    go('/deciding', { state: { draft } });
  };

  return (
    <MobileShell testId="pay-screen">
      <TopBar
        left={<IconButton label={t('common.back')} onClick={() => go('/home')} data-testid="pay-back"><ArrowLeft size={22} /></IconButton>}
        title={t('pay.title')}
        right={<IconButton label={t('common.close')} onClick={() => go('/home')}><X size={22} /></IconButton>}
      />
      <main className="flex flex-1 flex-col px-5 pb-5">
        <Card className="flex items-center gap-3 p-4" data-testid="selected-payee">
          <Avatar name={name} size={52} selected />
          <div className="min-w-0 flex-1">
            <p className="text-micro font-semibold text-g-600">{t('pay.to')}</p>
            <p className="truncate font-bold">{name}</p>
            <p className="truncate font-mono text-micro text-g-600">{vpa}</p>
          </div>
          <Button size="md" variant="ghost" onClick={() => setPicking((x) => !x)} data-testid="change-payee">{t('pay.change')}</Button>
        </Card>
        {picking && (
          <div className="fade mt-2">
            <AvatarRow label={t('home.people')} people={PAYEES} selected={known?.id} onSelect={(id) => { setPicking(false); go(`/pay?vpa=${PAYEES.find((p) => p.id === id)!.vpa}&amt=${amt}`, { replace: true }); }} onAdd={() => go('/pay/new')} addLabel={t('home.newPayee')} />
          </div>
        )}
        <div className="flex flex-1 flex-col items-center justify-center py-6">
          <AmountDisplay rupees={amt || '0'} typing label={t('pay.amountLabel', { amount: formatINR(paise, true) })} testId="pay-amount" />
          <p className="mt-4 flex items-center gap-2 rounded-pill bg-g-100 px-3.5 py-2 text-micro font-semibold text-g-700"><Lock size={14} /> {t('pay.note')}</p>
        </div>
        <Keypad onKey={(k) => setAmt((a) => applyKey(a, k))} backLabel={t('common.backspace')} />
        <Button full className="mt-4" disabled={paise <= 0} onClick={pay} data-testid="pay-submit">
          {paise > 0 ? t('pay.button', { amount: formatINR(paise) }) : t('pay.enter')}
        </Button>
      </main>
    </MobileShell>
  );
}

export function NewPayee() {
  const { t } = useI18n();
  const go = useGo();
  const [vpa, setVpa] = useState('');
  const [name, setName] = useState('');
  const [amt, setAmt] = useState('');
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[a-z0-9.\-_]{2,}@[a-z]{3,}$/i.test(vpa.trim())) return setErr(t('pay.invalidVpa'));
    go(`/pay?vpa=${encodeURIComponent(vpa.trim().toLowerCase())}&name=${encodeURIComponent(name.trim() || vpa.trim())}&amt=${amt || '0'}`);
  };
  return (
    <MobileShell testId="new-payee-screen">
      <TopBar left={<IconButton label={t('common.back')} onClick={() => go('/home')}><ArrowLeft size={22} /></IconButton>} title={t('pay.newTitle')} />
      <form onSubmit={submit} className="flex flex-1 flex-col gap-4 px-5 pb-6">
        <Field label={t('pay.upi')} value={vpa} onChange={(e) => { setVpa(e.target.value); setErr(''); }} placeholder="name@mockupi" error={err} autoCapitalize="none" className="font-mono" data-testid="new-payee-vpa" />
        <Field label={t('pay.name')} value={name} onChange={(e) => setName(e.target.value)} data-testid="new-payee-name" />
        <Field label={t('pay.amount')} value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" data-testid="new-payee-amount" />
        <p className="rounded-tile bg-g-100 p-4 text-small">{t('pay.newHint')}</p>
        <div className="mt-auto"><Button type="submit" full data-testid="new-payee-continue">{t('pay.continue')}</Button></div>
      </form>
      <PayerNav />
    </MobileShell>
  );
}
