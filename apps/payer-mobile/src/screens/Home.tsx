import { Bell, ListChecks, MonitorSmartphone, MonitorUp, Phone, Clock3, History as HistoryIcon, Check, AlertTriangle, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@viraam/i18n';
import { api, payerStats, useAsync, useLiveEvents, useNow, PAYEES } from '@viraam/api';
import { AvatarRow, Avatar, Card, IconButton, MiniBars, MobileShell, IlloShield, Segmented, Toggle, Button, cx, formatINR, mmss, useGo } from '@viraam/ui';
import { NO_SENSORS, callSeconds, offHourNow, payer, setSensors } from '../store';
import { PayerNav } from '../nav';

function SenseRow({ icon, label, value, risky, testId }: { icon: ReactNode; label: string; value: string; risky: boolean; testId: string }) {
  const { t } = useI18n();
  return (
    <li className="flex items-center gap-3 py-2.5" data-testid={testId}>
      <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', risky ? 'bg-ink text-white' : 'bg-g-100')}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-micro font-semibold text-g-600">{label}</span>
        <span className={cx('block', risky ? 'font-extrabold' : 'font-medium')}>{value}</span>
      </span>
      {risky ? <AlertTriangle size={20} aria-label={t('sense.risky')} /> : <Check size={20} className="text-g-500" aria-hidden />}
    </li>
  );
}

function SensorCard({ count, usualMax }: { count: number; usualMax: number }) {
  const { t } = useI18n();
  const s = payer.use().sensors;
  const now = useNow();
  const secs = callSeconds(s, now);
  const off = offHourNow(s, now);
  const call = s.call === 'NONE' ? t('sense.callNone') : t(s.call === 'KNOWN' ? 'sense.callKnown' : 'sense.callUnknown', { time: mmss(secs) });
  return (
    <Card data-testid="sensor-card">
      <h2 className="font-bold">{t('home.sees')}</h2>
      <p className="mb-2 text-micro font-semibold text-g-500">({t('home.stays')})</p>
      <ul className="divide-y divide-g-100">
        <SenseRow testId="sense-call" icon={<Phone size={20} />} label={t('sense.call')} value={call} risky={s.call === 'UNKNOWN'} />
        <SenseRow testId="sense-remote" icon={<MonitorSmartphone size={20} />} label={t('sense.remote')} value={t(s.remoteApp ? 'sense.remoteOn' : 'sense.remoteNone')} risky={s.remoteApp} />
        <SenseRow testId="sense-screen" icon={<MonitorUp size={20} />} label={t('sense.screen')} value={t(s.screenShared ? 'sense.screenYes' : 'sense.screenNo')} risky={s.screenShared} />
        <SenseRow testId="sense-time" icon={<Clock3 size={20} />} label={t('sense.time')} value={t(off ? 'sense.timeOff' : 'sense.timeUsual')} risky={off} />
        <SenseRow testId="sense-history" icon={<HistoryIcon size={20} />} label={t('nav.history')} value={t('sense.history', { n: count, amount: formatINR(usualMax) })} risky={false} />
      </ul>
    </Card>
  );
}

function DemoControls() {
  const { t } = useI18n();
  const s = payer.use().sensors;
  const flags = api.demo?.flags();
  const scam = () => setSensors({ call: 'UNKNOWN', callStartedAt: Date.now() - 31 * 60_000, screenShared: true, remoteApp: true, offHour: true });
  return (
    <details id="demo-controls" className="group rounded-card bg-white p-5 shadow-soft" data-testid="demo-controls">
      <summary className="flex min-h-[3rem] cursor-pointer list-none items-center justify-between font-bold">
        <span className="flex items-center gap-2"><ListChecks size={20} /> {t('demo.title')}</span>
        <span aria-hidden className="text-h2 transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="mt-3 space-y-3">
        <div>
          <p className="mb-2 text-small font-semibold">{t('demo.call')}</p>
          <Segmented label={t('demo.call')} full testId="demo-call" value={s.call}
            onChange={(v) => setSensors({ call: v, callStartedAt: v === 'NONE' ? null : Date.now() })}
            options={[{ value: 'NONE', label: t('demo.none') }, { value: 'UNKNOWN', label: t('demo.unknown') }, { value: 'KNOWN', label: t('demo.known') }]} />
        </div>
        <Toggle label={t('demo.screen')} checked={s.screenShared} onChange={(v) => setSensors({ screenShared: v })} testId="demo-screen" />
        <Toggle label={t('demo.remote')} checked={s.remoteApp} onChange={(v) => setSensors({ remoteApp: v })} testId="demo-remote" />
        <Toggle label={t('demo.offHour')} checked={s.offHour} onChange={(v) => setSensors({ offHour: v })} testId="demo-offhour" />
        <Toggle label={t('demo.sideload')} checked={s.sideloaded} onChange={(v) => setSensors({ sideloaded: v })} testId="demo-sideload" />
        <Toggle label={t('demo.rapid')} checked={s.rapid} onChange={(v) => setSensors({ rapid: v })} testId="demo-rapid" />
        {api.demo && flags && (
          <>
            <Toggle label={t('demo.tamper')} checked={flags.tamperNext} onChange={(v) => { api.demo!.setTamperNext(v); setSensors({}); }} testId="demo-tamper" />
            <Toggle label={t('demo.offline')} checked={flags.offline} onChange={(v) => { api.demo!.setOffline(v); setSensors({}); }} testId="demo-offline" />
          </>
        )}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button size="md" onClick={scam} data-testid="demo-scam-preset">{t('demo.scamPreset')}</Button>
          <Button size="md" variant="secondary" onClick={() => setSensors(NO_SENSORS)} data-testid="demo-clear">{t('demo.clear')}</Button>
        </div>
      </div>
    </details>
  );
}

export function Home() {
  const { t } = useI18n();
  const st = payer.use();
  const go = useGo();
  const { data, reload } = useAsync(() => api.listPayments({ deviceId: st.deviceId }), [st.deviceId]);
  useLiveEvents(() => reload());
  const payments = data ?? [];
  const stats = payerStats(payments, st.deviceId);
  const protectedN = payments.filter((p) => p.status === 'DECLINED').length;
  const recent = payments.filter((p) => p.status === 'SETTLED').slice(0, 12).reverse().map((p) => p.amountPaise);
  return (
    <MobileShell testId="payer-home">
      <header className="flex items-center gap-3 px-5 pb-2 pt-5">
        <Avatar name={st.name} size={48} />
        <div className="flex-1">
          <p className="text-micro font-semibold text-g-600">{t('home.protectedBy')}</p>
          <h1 className="font-display text-h2 font-bold" data-testid="home-greeting">{t('home.hello', { name: st.name })}</h1>
        </div>
        <IconButton label={t('nav.history')} onClick={() => go('/history')} data-testid="home-bell"><Bell size={20} /></IconButton>
        <IconButton label={t('common.checklist')} onClick={() => { const d = document.getElementById('demo-controls') as HTMLDetailsElement | null; if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); } }} data-testid="home-checklist"><ListChecks size={20} /></IconButton>
      </header>
      <main className="flex-1 space-y-5 px-5 pb-8 pt-3">
        {protectedN > 0 && (
          <Card dark className="rise relative flex items-center gap-4 overflow-hidden" data-testid="protected-card">
            <div className="flex-1">
              <p className="font-display text-h2 font-bold">{t('home.protected')}</p>
              <p className="mt-1 text-small text-white/75">{t('home.protectedBody', { n: protectedN })}</p>
            </div>
            <IlloShield className="h-20 w-20 shrink-0" />
          </Card>
        )}
        <SensorCard count={stats.count} usualMax={stats.usualMaxPaise} />
        <section aria-labelledby="people-h">
          <div className="mb-1 flex items-end justify-between">
            <h2 id="people-h" className="text-h3 font-bold">{t('home.people')}</h2>
            <MiniBars values={recent.length ? recent : [1]} label={t('sense.history', { n: stats.count, amount: formatINR(stats.usualMaxPaise) })} highlightLast />
          </div>
          <AvatarRow label={t('home.people')} people={PAYEES} onSelect={(id) => go(`/pay?vpa=${PAYEES.find((p) => p.id === id)!.vpa}`)} onAdd={() => go('/pay/new')} addLabel={t('home.newPayee')} />
        </section>
        <Card className="flex items-center gap-3 bg-g-100 shadow-none">
          <ShieldCheck size={22} className="shrink-0" />
          <p className="text-small font-medium">{t('pay.note')}</p>
        </Card>
        <DemoControls />
      </main>
      <PayerNav />
    </MobileShell>
  );
}
