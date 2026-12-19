import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Play, RotateCcw, Smartphone, Users, MonitorPlay, Palette, Clock } from 'lucide-react';
import { api, SEED_IDS, type Scenario } from '@viraam/api';
import { Button, Card, Doodles, IlloPhone, LangSwitch, PosterTitle, cx } from '@viraam/ui';

const PAYER: [string, string][] = [
  ['Onboarding · 5 steps', '/payer/onboarding/1'],
  ['Home', '/payer/home'],
  ['Pay (keypad)', '/payer/pay'],
  ['New payee', '/payer/pay/new'],
  ['Payment sent (ALLOW)', `/payer/sent/${SEED_IDS.lastAllow}`],
  ['Payment stopped (DECLINED)', `/payer/stopped/${SEED_IDS.denied}`],
  ['Rejected', '/payer/result/rejected'],
  ['Could not reach the bank', '/payer/result/offline'],
  ['Too many payments', '/payer/result/rate?wait=60'],
  ['History', '/payer/history'],
  ['Settings', '/payer/settings'],
  ['Invite trusted contact (QR)', '/payer/invite'],
];
const TRUSTED: [string, string][] = [
  ['Onboarding · 5 steps', '/trusted/onboarding/1'],
  ['Onboarding · step 4 (scan first)', '/trusted/onboarding/4'],
  ['QR viewfinder', '/trusted/scan'],
  ['Family protection (home)', '/trusted/home'],
  ['Limit card (gauge)', '/trusted/limit'],
  ['Recent decisions', '/trusted/decisions'],
  ['After deciding · denied', `/trusted/done/${SEED_IDS.deniedHold}?r=denied`],
  ['After deciding · approved', `/trusted/done/${SEED_IDS.deniedHold}?r=approved`],
  ['Settings', '/trusted/settings'],
];
const CONSOLE: [string, string][] = [
  ['Login (analyst / viewer)', '/console/login'],
  ['Live stream', '/console/live'],
  ['History', '/console/history'],
  ['Scam list', '/console/scamlist'],
  ['Devices & keys', '/console/devices'],
  ['Audit log', '/console/audit'],
  ['Wire log', '/console/wire'],
];

function LinkList({ items, prefix }: { items: [string, string][]; prefix: string }) {
  return (
    <ul className="divide-y divide-g-100">
      {items.map(([label, to]) => (
        <li key={to}>
          <Link to={to} data-testid={`index-link-${prefix}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="group flex min-h-[3rem] items-center justify-between gap-3 py-2 font-semibold">
            {label}
            <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Column({ title, icon, children, dark }: { title: string; icon: ReactNode; children: ReactNode; dark?: boolean }) {
  return (
    <Card dark={dark} className="p-6">
      <h2 className="mb-3 flex items-center gap-3 font-display text-h2 font-bold">{icon}{title}</h2>
      {children}
    </Card>
  );
}

export function Index() {
  const nav = useNavigate();
  const run = async (s: Scenario, open: (id: string, holdId?: string) => string) => {
    const p = await api.demo!.simulate(s);
    nav(open(p.paymentId, p.hold?.holdId));
  };
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper">
      <div className="relative mx-auto max-w-[1400px] px-6 py-10 md:px-10">
        <Doodles className="pointer-events-none absolute -right-6 -top-6 h-56 w-56 text-g-200" />
        <header className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-end gap-6">
            <PosterTitle words="VIRAAM|PAUSE ↗|BEFORE YOU PAY" className="text-[3.25rem] md:text-[4.5rem]" />
            <IlloPhone className="hidden h-40 w-40 md:block" />
          </div>
          <div className="space-y-3">
            <LangSwitch />
            <p className="max-w-sm text-small text-g-600">Coercion-aware circuit breaker for UPI. Demo index for every screen. All people, accounts and money are fictional (sandbox, <code>@mockupi</code>).</p>
          </div>
        </header>

        <Card dark className="relative mt-10 p-6" data-testid="scenario-panel">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="mr-4 font-display text-h2 font-bold">Run a live scenario</h2>
            <Button size="md" variant="inverse" icon={<Play size={16} />} onClick={() => run('digital_arrest', (id) => `/payer/paused/${id}`)} data-testid="run-digital-arrest-payer">Digital arrest → Asha's paused screen</Button>
            <Button size="md" variant="inverse" icon={<Play size={16} />} onClick={() => run('digital_arrest', (_, h) => `/trusted/decide/${h}`)} data-testid="run-digital-arrest-trusted">Digital arrest → Ravi's decision</Button>
            <Button size="md" variant="inverseOutline" icon={<Clock size={16} />} onClick={() => run('cooling', (id) => `/payer/moment/${id}`)} data-testid="run-cooling">Cooling-off → Take a moment</Button>
            <Button size="md" variant="inverseOutline" icon={<RotateCcw size={16} />} onClick={() => api.demo!.reset()} data-testid="reset-demo">Reset demo data</Button>
          </div>
          <p className="mt-4 text-small text-white/70">Tip: open Asha, Ravi and the console in three browser tabs. The mock API syncs them live, like the real SSE stream. Holds auto-deny after 120 s.</p>
        </Card>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          <Column title="A · Payer app (Asha)" icon={<Smartphone size={26} />}><LinkList items={PAYER} prefix="payer" /></Column>
          <Column title="B · Trusted contact (Ravi)" icon={<Users size={26} />}><LinkList items={TRUSTED} prefix="trusted" /></Column>
          <div className="space-y-5">
            <Column title="C · Bank console" icon={<MonitorPlay size={26} />}><LinkList items={CONSOLE} prefix="console" /></Column>
            <Column title="F · Design system" icon={<Palette size={26} />}><LinkList items={[['Tokens & components', '/design']]} prefix="design" /></Column>
            <Card className={cx('hatch-light border-2 border-dashed border-g-400 p-6 shadow-none')}>
              <h2 className="font-display text-h3 font-bold">Next round</h2>
              <p className="mt-1 text-small text-g-700">D · Trusted-contact web app and E · Payer simulator (phone frame + "stayed on phone" vs "sent to bank").</p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
