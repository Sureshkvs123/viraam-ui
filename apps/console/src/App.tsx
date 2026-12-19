import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LogOut, RotateCcw, Play } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api, useAsync, useLiveEvents } from '@viraam/api';
import { session, useRole, SCENARIOS } from './session';
import { AppBase, Button, Card, Chip, Field, IlloPhone, LangSwitch, PosterTitle, SegmentBar, cx, useBase, useGo } from '@viraam/ui';
import { Live } from './Live';
import { Audit, Devices, HistoryTable, ScamList, Wire } from './Tables';


function Login() {
  const { t } = useI18n();
  const go = useGo();
  const [u, setU] = useState('analyst');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      const s = await api.login(u.trim(), p);
      api.setToken(s.token);
      session.set({ token: s.token, role: s.role, username: s.username });
      go('/live');
    } catch { setErr(t('c.login.error')); }
  };
  return (
    <div className="grid min-h-screen lg:grid-cols-2" data-testid="console-login">
      <div className="on-dark relative flex flex-col justify-between overflow-hidden bg-ink p-12 text-white">
        <p className="font-display text-h2 font-bold">VIRAAM</p>
        <div className="flex items-end gap-6">
          <PosterTitle words="BANK|CONSOLE ↗|LIVE" invert className="text-[2.75rem] sm:text-[4rem]" />
          <IlloPhone className="hidden h-56 w-56 xl:block" />
        </div>
        <p className="text-white/60">{t('common.sandbox')}</p>
      </div>
      <div className="flex items-center justify-center p-10">
        <form onSubmit={submit} className="w-full max-w-md space-y-5">
          <div className="flex justify-end"><LangSwitch /></div>
          <h1 className="font-display text-h1 font-bold">{t('c.login.title')}</h1>
          <Field label={t('c.login.user')} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" data-testid="login-username" />
          <Field label={t('c.login.pass')} type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" error={err} data-testid="login-password" />
          <Button type="submit" full data-testid="login-submit">{t('c.login.submit')}</Button>
          {api.mode === 'mock' && <p className="text-small text-g-600">{t('c.login.hint')}</p>}
        </form>
      </div>
    </div>
  );
}

function Tile({ label, value, testId, dark }: { label: string; value: ReactNode; testId: string; dark?: boolean }) {
  return (
    <Card dark={dark} className="p-4" data-testid={testId}>
      <p className={cx('text-micro font-semibold', dark ? 'text-white/70' : 'text-g-600')}>{label}</p>
      <p className="mt-1 font-display text-[2rem] font-bold leading-none tabular">{value}</p>
    </Card>
  );
}

function Header() {
  const { t } = useI18n();
  const role = useRole();
  const go = useGo();
  const m = useAsync(() => api.metrics(), []);
  const status = useLiveEvents(() => m.reload());
  const c = m.data?.counts;
  return (
    <header className="on-dark bg-ink text-white">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-4 px-8 py-5">
        <p className="font-display text-[2rem] font-bold leading-none">VIRAAM</p>
        <span className="text-h3 text-white/70">{t('c.title')}</span>
        <span data-testid="live-pill" className={cx('inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-small font-bold', status === 'live' ? 'bg-white text-ink' : 'hatch-white border border-white')}>
          <span className={cx('h-2.5 w-2.5 rounded-full', status === 'live' ? 'bg-ink' : 'bg-white')} />{status === 'live' ? t('c.live') : t('c.offline')}
        </span>
        <Chip tone="ghost" data-testid="db-chip">{m.data?.db ?? '…'}</Chip>
        <Chip tone="ghost">{api.mode.toUpperCase()}</Chip>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <LangSwitch dark />
          <Chip tone="ghost" data-testid="role-chip">{role === 'analyst' ? t('c.role.analyst') : t('c.role.viewer')}</Chip>
          {role === 'analyst' && api.demo && <Button size="md" variant="inverse" icon={<RotateCcw size={18} />} onClick={() => api.demo!.reset()} data-testid="reset-demo-button">{t('c.reset')}</Button>}
          <Button size="md" variant="inverseOutline" icon={<LogOut size={18} />} onClick={() => { session.reset(); api.setToken(null); go('/login'); }} data-testid="logout-button">{t('c.logout')}</Button>
        </div>
      </div>
      <div className="bg-paper text-ink">
        <div className="mx-auto grid max-w-[1600px] grid-cols-2 gap-3 px-8 py-5 md:grid-cols-4 xl:grid-cols-7">
          <Tile dark label={t('m.p95')} value={m.data ? `${m.data.p95DecisionMs} ms` : '…'} testId="metric-p95" />
          <Tile dark label={t('m.push')} value={m.data ? `${m.data.holdPushP50S.toFixed(2)} s` : '…'} testId="metric-push" />
          <Tile label="ALLOW" value={c?.ALLOW ?? '…'} testId="metric-allow" />
          <Tile label="STEP_UP" value={c?.STEP_UP ?? '…'} testId="metric-stepup" />
          <Tile label="HOLD" value={c?.HOLD ?? '…'} testId="metric-hold" />
          <Tile label="REJECTED" value={c?.REJECTED ?? '…'} testId="metric-rejected" />
          <Tile label={t('m.rate')} value={m.data?.rateLimited ?? '…'} testId="metric-rate" />
          {c && <SegmentBar className="col-span-full" label="Outcomes" parts={[{ label: 'HOLD', value: c.HOLD, tone: 'ink' }, { label: 'STEP_UP', value: c.STEP_UP, tone: 'hatch' }, { label: 'ALLOW', value: c.ALLOW, tone: 'grey' }, { label: 'REJECTED', value: c.REJECTED, tone: 'light' }]} />}
        </div>
      </div>
    </header>
  );
}

const TABS = [['live', 'c.nav.live'], ['history', 'c.nav.history'], ['scamlist', 'c.nav.scam'], ['devices', 'c.nav.devices'], ['audit', 'c.nav.audit'], ['wire', 'c.nav.wire']] as const;

function Shell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { base, inHub } = useBase();
  const path = useLocation().pathname.slice(base.length);
  const role = useRole();
  return (
    <div className="min-h-screen bg-paper">
      <Header />
      <nav aria-label={t('nav.main')} className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-8 pb-2">
        <div className="flex flex-wrap gap-1 rounded-[26px] bg-g-100 p-1">
          {TABS.map(([to, key]) => (
            <Link key={to} to={`${base}/${to}`} aria-current={path.startsWith(`/${to}`) ? 'page' : undefined} data-testid={`console-tab-${to}`}
              className={cx('flex min-h-[2.75rem] items-center rounded-pill px-5 font-semibold transition-colors', path.startsWith(`/${to}`) ? 'bg-ink text-white' : 'text-g-700 hover:text-ink')}>
              {t(key)}
            </Link>
          ))}
        </div>
        {role === 'analyst' && api.demo && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-small font-semibold text-g-600">{t('c.simulate')}:</span>
            {SCENARIOS.map((s) => <Button key={s} size="md" variant="secondary" icon={<Play size={14} />} onClick={() => api.demo!.simulate(s)} data-testid={`simulate-${s}`}>{t(`sc.${s}`)}</Button>)}
          </div>
        )}
        {inHub && <Link to="/" className="text-small font-semibold underline" data-testid="console-demo-index">Demo index</Link>}
      </nav>
      <main className="mx-auto max-w-[1600px] px-8 pb-16 pt-4">{children}</main>
    </div>
  );
}

function Authed({ base, children }: { base: string; children: ReactNode }) {
  const s = session.use();
  if (!s.token) return <Navigate to={`${base}/login`} replace />;
  api.setToken(s.token);
  return <Shell>{children}</Shell>;
}

export function ConsoleApp({ base = '', siblings = { payer: '', trusted: '', console: '' }, inHub = false }: { base?: string; siblings?: { payer: string; trusted: string; console: string }; inHub?: boolean }) {
  const a = (el: ReactNode) => <Authed base={base}>{el}</Authed>;
  return (
    <AppBase value={{ base, siblings, inHub }}>
      <Routes>
        <Route index element={<Navigate to={`${base}/live`} replace />} />
        <Route path="login" element={<Login />} />
        <Route path="live" element={a(<Live />)} />
        <Route path="history" element={a(<HistoryTable />)} />
        <Route path="scamlist" element={a(<ScamList />)} />
        <Route path="devices" element={a(<Devices />)} />
        <Route path="audit" element={a(<Audit />)} />
        <Route path="wire" element={a(<Wire />)} />
        <Route path="*" element={<Navigate to={`${base}/live`} replace />} />
      </Routes>
    </AppBase>
  );
}
