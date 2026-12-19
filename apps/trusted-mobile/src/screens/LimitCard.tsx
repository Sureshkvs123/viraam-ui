import { useEffect, useState } from 'react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents } from '@viraam/api';
import { Button, Card, Field, Gauge, Slider, formatINR } from '@viraam/ui';
import { trusted } from '../store';

const MAX = 100_000;

export function LimitCard() {
  const { t } = useI18n();
  const s = trusted.use();
  const { data, reload } = useAsync(() => api.getContacts(), []);
  useLiveEvents((e) => e.type === 'refresh' && reload());
  const current = data?.[0]?.limitPaise ?? null;
  const [val, setVal] = useState(10_000);
  const [msg, setMsg] = useState('');
  useEffect(() => { if (current != null) setVal(Math.round(current / 100)); }, [current]);
  const save = async (paise: number | null) => {
    await api.setContactLimit(paise);
    setMsg(t(paise == null ? 'limit.removed' : 'limit.saved'));
    reload();
  };
  return (
    <Card data-testid="limit-card">
      <h2 className="font-display text-h2 font-bold">{t('limit.title')}</h2>
      <div className="mt-4">
        <Gauge value={current == null ? 0 : current / 100} max={MAX} label={current == null ? t('limit.none') : t('limit.current', { amount: formatINR(current) })}>
          <span className="font-display text-[2rem] font-bold leading-none tabular" data-testid="limit-current">{current == null ? t('limit.none') : formatINR(current)}</span>
          {current != null && <span className="mt-1 text-small font-semibold text-g-600">{t('limit.current', { amount: '' }).trim()}</span>}
        </Gauge>
      </div>
      <Slider min={1000} max={MAX} step={1000} value={val} onChange={setVal} format={(v) => formatINR(v * 100)} label={t('limit.slider')} testId="limit-slider" />
      <Field label={t('limit.input')} inputMode="numeric" value={String(val)} onChange={(e) => setVal(Math.min(10_00_000, Number(e.target.value.replace(/\D/g, '')) || 0))} data-testid="limit-input" />
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Button size="md" onClick={() => save(val * 100)} disabled={val <= 0} data-testid="limit-save">{t('limit.save')}</Button>
        <Button size="md" variant="secondary" onClick={() => save(null)} disabled={current == null} data-testid="limit-remove">{t('limit.remove')}</Button>
      </div>
      {msg && <p role="status" className="mt-3 font-semibold" data-testid="limit-status">✓ {msg}</p>}
      <p className="mt-4 rounded-tile bg-g-100 p-4 text-small">{t('limit.explain', { name: s.protects })}</p>
    </Card>
  );
}
