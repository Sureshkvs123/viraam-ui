import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Check, Copy, Phone, ShieldAlert, ShieldX, WifiOff, Hourglass, X, Flag } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useNow } from '@viraam/api';
import { AmountDisplay, Button, Card, IconButton, IlloHands, IlloShield, MobileShell, OutcomeBadge, PayeeLine, buttonClass, useGo } from '@viraam/ui';

export function Sent() {
  const { t } = useI18n();
  const go = useGo();
  const { id = '' } = useParams();
  const { data: p } = useAsync(() => api.getPayment(id), [id]);
  const [copied, setCopied] = useState(false);
  if (!p) return <MobileShell><p className="p-8">{t('common.loading')}</p></MobileShell>;
  const txn = p.rail?.sandboxTxnId ?? '—';
  return (
    <MobileShell testId="sent-screen">
      <div className="flex justify-end px-5 pt-5"><IconButton label={t('common.close')} onClick={() => go('/home')}><X size={22} /></IconButton></div>
      <main className="flex flex-1 flex-col px-6 pb-6">
        <div className="rise flex flex-col items-center text-center">
          <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-ink text-white"><Check size={46} strokeWidth={3} /></span>
          <h1 className="mt-6 font-display text-h1 font-bold" data-testid="sent-title">{t('sent.title')}</h1>
          <div className="mt-4"><AmountDisplay paise={p.amountPaise} size="lg" /></div>
        </div>
        <Card className="mt-6 space-y-4">
          <PayeeLine paise={p.amountPaise} name={p.payeeName} vpa={p.payeeVpa} />
          <div className="rounded-tile bg-g-100 p-4">
            <p className="text-micro font-semibold text-g-600">{t('sent.txn')}</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="break-all font-mono text-small font-semibold" data-testid="sent-txn-id">{txn}</code>
              <IconButton tone="white" label={copied ? t('sent.copied') : t('sent.copy')} onClick={() => { navigator.clipboard?.writeText(txn); setCopied(true); }}>{copied ? <Check size={18} /> : <Copy size={18} />}</IconButton>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OutcomeBadge outcome={p.outcome === 'UNATTESTED' ? 'UNATTESTED' : p.outcome as 'ALLOW'} />
            <span className="font-mono text-small font-semibold" data-testid="sent-decision">{t('sent.decision', { outcome: p.outcome, risk: p.bankRisk?.final ?? 0 })}</span>
          </div>
          {p.hold?.resolution === 'APPROVED' && <p className="font-semibold" data-testid="sent-approved-by">{t('sent.approvedBy', { name: p.resolvedBy ?? p.hold.contactName })}</p>}
        </Card>
        <p className="mt-4 text-center text-micro font-semibold text-g-500">{t('common.sandbox')}</p>
        <div className="mt-auto pt-6"><Button full onClick={() => go('/home')} data-testid="sent-home">{t('sent.home')}</Button></div>
      </main>
    </MobileShell>
  );
}

export function Stopped() {
  const { t } = useI18n();
  const go = useGo();
  const { id = '' } = useParams();
  const { data: p } = useAsync(() => api.getPayment(id), [id]);
  const [reports, setReports] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  if (!p) return <MobileShell><p className="p-8">{t('common.loading')}</p></MobileShell>;
  const r = p.hold?.resolution;
  const who = r === 'DENIED' ? t('stopped.by', { name: p.resolvedBy ?? p.hold?.contactName ?? 'Ravi' }) : r === 'EXPIRED' ? t('stopped.expired') : t('stopped.byYou');
  const report = async () => {
    setBusy(true);
    try { setReports((await api.report({ payeeVpa: p.payeeVpa, payeeName: p.payeeName, paymentId: p.paymentId })).reports); } finally { setBusy(false); }
  };
  return (
    <MobileShell testId="stopped-screen">
      <div className="flex justify-end px-5 pt-5"><IconButton label={t('common.close')} onClick={() => go('/home')}><X size={22} /></IconButton></div>
      <main className="flex flex-1 flex-col px-6 pb-6">
        <Card dark className="rise relative overflow-hidden p-6">
          <IlloHands className="absolute -right-6 -top-4 h-36 w-36 text-white/25" />
          <OutcomeBadge outcome="STOPPED" />
          <h1 className="relative mt-4 font-display text-[2.3rem] font-bold leading-[1.08]" data-testid="stopped-title">{t('stopped.title')}</h1>
          <p className="relative mt-3 font-semibold text-white/80" data-testid="stopped-by">{who}</p>
        </Card>
        <Card className="mt-4"><PayeeLine paise={p.amountPaise} name={p.payeeName} vpa={p.payeeVpa} /></Card>
        {reports !== null && (
          <p role="status" className="rise mt-4 flex gap-3 rounded-tile border-2 border-ink bg-white p-4 font-semibold" data-testid="report-confirmation">
            <Flag size={20} className="mt-0.5 shrink-0" /> {t('stopped.reported', { n: reports })}
          </p>
        )}
        <div className="mt-auto space-y-3 pt-6">
          {reports === null && <Button full disabled={busy} icon={<ShieldAlert size={20} />} onClick={report} data-testid="report-scam-button">{t('stopped.report')}</Button>}
          <a href="tel:1930" className={buttonClass('secondary')} data-testid="call-1930-button"><Phone size={20} /> {t('common.call1930')}</a>
          <Button full variant="ghost" onClick={() => go('/home')} data-testid="stopped-home">{t('sent.home')}</Button>
        </div>
      </main>
    </MobileShell>
  );
}

export function OtherResult() {
  const { t } = useI18n();
  const go = useGo();
  const { kind = 'offline' } = useParams();
  const [qs] = useSearchParams();
  const [until] = useState(() => Date.now() + Number(qs.get('wait') ?? 60) * 1000);
  const now = useNow();
  const wait = Math.max(0, Math.ceil((until - now) / 1000));
  const cfg = {
    rejected: { Icon: ShieldX, title: t('result.rejected.title'), body: t('result.rejected.body') },
    offline: { Icon: WifiOff, title: t('result.offline.title'), body: t('result.offline.body') },
    rate: { Icon: Hourglass, title: t('result.rate.title'), body: t('result.rate.body', { n: wait }) },
  }[kind as 'rejected' | 'offline' | 'rate'] ?? { Icon: WifiOff, title: t('result.offline.title'), body: t('result.offline.body') };
  return (
    <MobileShell testId={`result-${kind}`}>
      <main className="flex flex-1 flex-col px-6 pb-6 pt-16">
        <span className="hatch flex h-24 w-24 items-center justify-center rounded-full border-2 border-ink bg-white"><cfg.Icon size={40} /></span>
        {kind === 'rejected' && <div className="mt-6"><OutcomeBadge outcome="REJECTED" /></div>}
        <h1 className="mt-5 font-display text-h1 font-bold" data-testid="result-title">{cfg.title}</h1>
        <p className="mt-3 text-h3 text-g-700" role="status">{cfg.body}</p>
        <IlloShield className="mx-auto mt-10 h-32 w-32 text-g-300" />
        <div className="mt-auto space-y-3 pt-6">
          <Button full disabled={kind === 'rate' && wait > 0} onClick={() => go('/pay')} data-testid="result-try-again">{t('result.tryAgain')}{kind === 'rate' && wait > 0 ? ` · ${wait} s` : ''}</Button>
          <Button full variant="secondary" onClick={() => go('/home')}>{t('sent.home')}</Button>
        </div>
      </main>
    </MobileShell>
  );
}
