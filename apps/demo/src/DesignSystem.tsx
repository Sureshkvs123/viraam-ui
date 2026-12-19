import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bell, ListChecks, Menu, X } from 'lucide-react';
import { PAYEES } from '@viraam/api';
import {
  AmountDisplay, AvatarRow, Button, Card, Chip, CountdownRing, Dots, EvidenceChip, Field, FlagChip, Gauge, IconButton, IlloBell, IlloCoins,
  IlloHands, IlloKey, IlloPause, IlloPhone, IlloShield, Keypad, MiniBars, OutcomeBadge, PosterTitle, RiskBars, Segmented, SegmentBar,
  Slider, StepPill, Toggle, applyKey, formatINR, tokens,
} from '@viraam/ui';

function Block({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <h2 className="mb-4 text-micro font-bold uppercase tracking-[0.18em] text-g-500">{title}</h2>
      {children}
    </section>
  );
}

const ILLOS = { IlloPhone, IlloCoins, IlloHands, IlloPause, IlloBell, IlloShield, IlloKey };

export function DesignSystem() {
  const [tab, setTab] = useState('month');
  const [amt, setAmt] = useState('543');
  const [lim, setLim] = useState(10000);
  const [sel, setSel] = useState('ravi.kirana');
  const [on, setOn] = useState(true);
  const greys = Object.entries(tokens.color.g);
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper">
      <div className="mx-auto max-w-[1300px] space-y-14 px-6 py-10 md:px-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Link to="/" className="mb-6 inline-flex items-center gap-2 text-small font-semibold underline"><ArrowLeft size={16} /> Demo index</Link>
            <PosterTitle words="DESIGN|SYSTEM ↗|BLACK & WHITE" className="text-[2.25rem] sm:text-[3.5rem]" />
          </div>
          <p className="max-w-md text-g-600">Every token lives in <code className="font-mono">packages/ui/tokens.json</code> for the Jetpack Compose port. Status is never told by colour: icon, weight, fill (solid / outline / hatched) and words.</p>
        </header>

        <Block title="Colour">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-12">
            {[['ink', tokens.color.ink], ['paper', tokens.color.paper], ['white', tokens.color.white], ...greys.map(([k, v]) => [`g-${k}`, v])].map(([k, v]) => (
              <div key={k}><div className="h-20 rounded-tile shadow-inset" style={{ background: v }} /><p className="mt-2 font-mono text-micro font-semibold">{k}</p><p className="font-mono text-[0.7rem] text-g-600">{v}</p></div>
            ))}
          </div>
        </Block>

        <Block title="Type scale · Fraunces (display) + Figtree (UI)">
          <Card className="space-y-3">
            {Object.entries(tokens.typeScale).map(([k, v]) => (
              <div key={k} className="flex items-baseline gap-6 border-b border-g-100 pb-3 last:border-0">
                <span className="w-24 shrink-0 font-mono text-micro text-g-600">{k} · {(v as [string])[0]}</span>
                <span className={'min-w-0 break-words ' + (['amount', 'display', 'h1', 'h2'].includes(k) ? 'font-display font-bold' : 'font-sans')} style={{ fontSize: (v as [string])[0], lineHeight: 1.1 }}>{k === 'amount' ? '₹543.00' : 'A calm pause before you pay'}</span>
              </div>
            ))}
          </Card>
        </Block>

        <Block title="Telugu & Hindi">
          <div className="grid gap-4 md:grid-cols-2">
            <Card lang="te"><p className="font-display text-h1 font-bold">మీ డబ్బు మీ దగ్గరే ఉంది.</p><p className="mt-2">కాల్ కట్ చేయడం సురక్షితం. పోలీసులు ఎప్పుడూ కాల్‌లో డబ్బు పంపమని అడగరు.</p></Card>
            <Card lang="hi"><p className="font-display text-h1 font-bold">आपका पैसा आपके पास है।</p><p className="mt-2">कॉल काटना सुरक्षित है। पुलिस कभी कॉल पर पैसा भेजने को नहीं कहती।</p></Card>
          </div>
        </Block>

        <div className="grid gap-10 lg:grid-cols-2">
          <Block title="Buttons & icon buttons">
            <Card className="space-y-3">
              <Button full>Primary · Pay ₹500</Button>
              <Button full variant="secondary">Secondary · Cancel this payment</Button>
              <Button full variant="ghost">Ghost · Approve</Button>
              <div className="flex gap-2"><IconButton label="Back"><ArrowLeft size={20} /></IconButton><IconButton label="Close"><X size={20} /></IconButton><IconButton label="Menu"><Menu size={20} /></IconButton><IconButton label="Notifications"><Bell size={20} /></IconButton><IconButton label="Checklist"><ListChecks size={20} /></IconButton></div>
              <Card dark className="space-y-3"><Button full variant="inverse">Inverse · Read aloud again</Button><Button full variant="inverseOutline">Inverse outline</Button></Card>
            </Card>
          </Block>
          <Block title="Status badges, chips, tabs, steps">
            <Card className="space-y-5">
              <div className="flex flex-wrap gap-2">{(['ALLOW', 'STEP_UP', 'HOLD', 'STOPPED', 'REJECTED', 'UNATTESTED'] as const).map((o) => <OutcomeBadge key={o} outcome={o} size="lg" />)}</div>
              <div className="flex flex-wrap gap-2"><Chip>grey</Chip><Chip tone="black">black</Chip><Chip tone="outline">outline</Chip><Chip tone="hatch">hatched</Chip></div>
              <div className="flex flex-wrap gap-2"><FlagChip code="PAYEE_REPORTED" label="On the community scam list" /><EvidenceChip code="SCREEN_SHARE_ACTIVE" label="Screen is shared or recorded" /></div>
              <Segmented label="Range" value={tab} onChange={setTab} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: '3m', label: '3 Month' }, { value: 'year', label: 'Year' }]} />
              <div className="flex items-center gap-4"><StepPill>Step 1/7</StepPill><Dots n={2} total={5} /></div>
              <Toggle label="On-device learned model" description="It can only raise risk" checked={on} onChange={setOn} />
              <Field label="UPI ID" placeholder="name@mockupi" />
            </Card>
          </Block>
          <Block title="Gauge, countdown, slider">
            <Card className="space-y-6">
              <Gauge value={lim} max={100000} label="limit">
                <span className="font-display text-[2rem] font-bold leading-none">{formatINR(lim * 100)}</span><span className="text-small font-semibold text-g-600">limit</span>
              </Gauge>
              <Slider min={1000} max={100000} step={1000} value={lim} onChange={setLim} format={(v) => formatINR(v * 100)} label="Limit" />
              <div className="flex flex-wrap items-center gap-6">
                <CountdownRing total={120} left={114} label="114 s left"><span className="font-display text-h2 font-bold">114</span></CountdownRing>
                <Gauge value={76} max={100} steps={5} label="risk 76" className="max-w-[12rem]"><span className="font-display text-h1 font-bold">76</span></Gauge>
              </div>
            </Card>
          </Block>
          <Block title="Amount & keypad">
            <Card className="space-y-5">
              <AmountDisplay rupees={amt || '0'} typing />
              <Keypad onKey={(k) => setAmt((a) => applyKey(a, k))} backLabel="Delete" />
            </Card>
          </Block>
          <Block title="Quick-send avatars">
            <Card><AvatarRow label="People" people={PAYEES} selected={sel} onSelect={setSel} onAdd={() => {}} addLabel="Add" /></Card>
          </Block>
          <Block title="Bars">
            <Card className="space-y-5">
              <RiskBars rows={[{ label: 'Device', value: 76.3, tone: 'grey' }, { label: 'Rules', value: 100, tone: 'hatch' }, { label: 'Model', value: 91.2, tone: 'grey' }, { label: 'Final', value: 100, tone: 'ink' }]} />
              <SegmentBar label="Outcomes" parts={[{ label: 'HOLD', value: 3, tone: 'ink' }, { label: 'STEP', value: 2, tone: 'hatch' }, { label: 'ALLOW', value: 27, tone: 'grey' }, { label: 'REJ', value: 1, tone: 'light' }]} />
              <MiniBars values={[3, 5, 2, 8, 4, 6, 9, 3, 7]} label="Weekly" highlightLast />
            </Card>
          </Block>
        </div>

        <Block title="Cards · hero, dark, white">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="flex items-end justify-between"><PosterTitle words="PROFIT|ZERO ↗|SCAMS" className="text-[2rem]" /><IlloCoins className="h-24 w-24" /></Card>
            <Card dark className="flex items-center gap-4"><div><p className="font-display text-h2 font-bold">You were protected</p><p className="text-small text-white/70">2 risky payments paused</p></div><IlloShield className="h-20 w-20 shrink-0" /></Card>
            <Card className="flex flex-col items-center text-center"><IlloBell className="h-24 w-24" /><p className="mt-2 font-semibold">No payments are waiting for you</p></Card>
          </div>
        </Block>

        <Block title="Illustrations · black ink line art">
          <div className="grid grid-cols-3 gap-4 md:grid-cols-7">
            {Object.entries(ILLOS).map(([k, I]) => <Card key={k} className="flex flex-col items-center"><I className="h-24 w-24" /><p className="mt-2 font-mono text-[0.7rem]">{k}</p></Card>)}
          </div>
        </Block>

        <Block title="Radii & shadows">
          <div className="flex flex-wrap gap-4">
            {Object.entries(tokens.radius).map(([k, v]) => <div key={k} className="flex h-24 w-28 items-end bg-white p-3 shadow-soft" style={{ borderRadius: v }}><span className="font-mono text-micro">{k} · {v}</span></div>)}
            {Object.keys(tokens.shadow).map((k) => <div key={k} className="flex h-24 w-28 items-end rounded-tile bg-white p-3" style={{ boxShadow: (tokens.shadow as Record<string, string>)[k] }}><span className="font-mono text-micro">shadow-{k}</span></div>)}
          </div>
        </Block>
      </div>
    </div>
  );
}
