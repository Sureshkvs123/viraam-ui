import { useState } from 'react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents, type PaymentRecord } from '@viraam/api';
import { Avatar, Card, IlloBell, MobileShell, Money, OutcomeBadge, Segmented, TopBar, displayOutcome, fmtDateTime, useGo } from '@viraam/ui';
import { payer, routeFor } from '../store';
import { PayerNav } from '../nav';

type F = 'all' | 'sent' | 'paused' | 'stopped';
const match: Record<F, (p: PaymentRecord) => boolean> = {
  all: () => true,
  sent: (p) => p.status === 'SETTLED',
  paused: (p) => p.outcome === 'HOLD' || p.outcome === 'STEP_UP',
  stopped: (p) => p.status === 'DECLINED' || p.status === 'REJECTED',
};

export function History() {
  const { t } = useI18n();
  const go = useGo();
  const st = payer.use();
  const [f, setF] = useState<F>('all');
  const { data, reload } = useAsync(() => api.listPayments({ deviceId: st.deviceId }), [st.deviceId]);
  useLiveEvents(() => reload());
  const rows = (data ?? []).filter(match[f]);
  return (
    <MobileShell testId="history-screen">
      <TopBar title={t('history.title')} />
      <main className="flex-1 px-5 pb-8">
        <Segmented full label={t('history.title')} value={f} onChange={setF} testId="history-filter"
          options={(['all', 'sent', 'paused', 'stopped'] as F[]).map((v) => ({ value: v, label: t(`filter.${v}`) }))} />
        {rows.length === 0 ? (
          <Card className="mt-5 flex flex-col items-center py-10 text-center">
            <IlloBell className="h-28 w-28" />
            <p className="mt-3 font-semibold">{t('history.empty')}</p>
          </Card>
        ) : (
          <ul className="mt-5 overflow-hidden rounded-card bg-white shadow-soft" data-testid="history-list">
            {rows.map((p) => (
              <li key={p.paymentId} className="border-b border-g-100 last:border-0">
                <button type="button" onClick={() => go(routeFor(p))} data-testid={`history-row-${p.paymentId}`} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-g-50">
                  <Avatar name={p.payeeName} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.payeeName}</span>
                    <span className="block text-micro text-g-600">{fmtDateTime(p.createdAt)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <Money paise={p.amountPaise} className="font-display font-bold" />
                    <OutcomeBadge outcome={displayOutcome(p)} size="sm" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
      <PayerNav />
    </MobileShell>
  );
}
