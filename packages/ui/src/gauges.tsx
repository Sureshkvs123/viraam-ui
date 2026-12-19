import type { ReactNode } from 'react';
import { cx } from './primitives';

const INK = '#0A0A0A';
const WHITE = '#FFFFFF';

export function Gauge({ value, max, steps = 4, label, dark, children, className }: {
  value: number; max: number; steps?: number; label: string; dark?: boolean; children?: ReactNode; className?: string;
}) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  const fg = dark ? WHITE : INK;
  const bg = dark ? INK : WHITE;
  const r = 110, c0 = 140, cy = 140;
  const arc = `M ${c0 - r} ${cy} A ${r} ${r} 0 0 1 ${c0 + r} ${cy}`;
  const markers = Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps;
    const a = Math.PI * (1 - f);
    return { x: c0 + r * Math.cos(a), y: cy - r * Math.sin(a), done: f <= pct + 1e-6 };
  });
  return (
    <div role="img" aria-label={label} className={cx('relative mx-auto w-full max-w-[19rem]', className)}>
      <svg viewBox="0 0 280 160" className="w-full" aria-hidden>
        <path d={arc} fill="none" stroke={dark ? 'rgba(255,255,255,0.16)' : '#EDEDEB'} strokeWidth={14} strokeLinecap="round" />
        <path d={arc} fill="none" stroke={fg} strokeWidth={14} strokeLinecap="round" pathLength={100} strokeDasharray={`${pct * 100} 100`} style={{ transition: 'stroke-dasharray 700ms cubic-bezier(.2,.8,.2,1)' }} />
        {markers.map((m, i) => (
          <g key={i} transform={`translate(${m.x} ${m.y})`}>
            <circle r={12} fill={m.done ? fg : bg} stroke={fg} strokeWidth={2} />
            {m.done ? (
              <path d="M-5 0.5 l3.4 3.4 L5.4 -4" stroke={bg} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <>
                <circle r={5.6} fill="none" stroke={fg} strokeWidth={1.6} />
                <path d="M0 -3 V0 L2 1.6" stroke={fg} strokeWidth={1.6} fill="none" strokeLinecap="round" />
              </>
            )}
          </g>
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center">{children}</div>
    </div>
  );
}

export function CountdownRing({ total, left, size = 112, dark, label, children, stroke = 6 }: {
  total: number; left: number; size?: number; dark?: boolean; label: string; children?: ReactNode; stroke?: number;
}) {
  const pct = total ? Math.max(0, Math.min(1, left / total)) : 0;
  return (
    <div role="timer" aria-label={label} className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={50} cy={50} r={44} fill="none" stroke={dark ? 'rgba(255,255,255,0.18)' : '#E0E0DE'} strokeWidth={stroke} />
        <circle cx={50} cy={50} r={44} fill="none" stroke={dark ? WHITE : INK} strokeWidth={stroke} strokeLinecap="round" pathLength={100} strokeDasharray={`${pct * 100} 100`} style={{ transition: 'stroke-dasharray 1s linear' }} />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}

export function Slider({ min, max, step, value, onChange, format, label, testId }: {
  min: number; max: number; step: number; value: number; onChange: (v: number) => void; format: (v: number) => string; label: string; testId?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="relative pb-3 pt-12">
      <div aria-hidden className="absolute top-0 whitespace-nowrap rounded-pill bg-ink px-3 py-1.5 text-small font-bold text-white transition-[left,transform] duration-75" style={{ left: `${pct}%`, transform: `translateX(-${pct}%)` }}>
        {format(value)}
      </div>
      <div className="relative h-1.5 rounded-full bg-g-200">
        <div className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${pct}%` }} />
        <div className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-white shadow-soft" style={{ left: `${pct}%` }} />
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={format(value)} data-testid={testId}
        className="absolute inset-x-0 bottom-0 h-12 w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export function RiskBars({ rows, dark }: { rows: { label: string; value: number | null; tone?: 'ink' | 'grey' | 'hatch' }[]; dark?: boolean }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3 text-small">
          <span className={cx('font-semibold', dark ? 'text-white/80' : 'text-g-700')}>{r.label}</span>
          <div className={cx('h-3 overflow-hidden rounded-full', dark ? 'bg-white/15' : 'bg-g-100')} role="img" aria-label={`${r.label} ${r.value ?? '—'}`}>
            <div
              className={cx('h-full rounded-full transition-[width] duration-700', r.tone === 'ink' ? (dark ? 'bg-white' : 'bg-ink') : r.tone === 'hatch' ? 'hatch border border-g-500 bg-white' : 'bg-g-400')}
              style={{ width: `${Math.max(0, Math.min(100, r.value ?? 0))}%` }}
            />
          </div>
          <span className="text-right font-mono font-semibold tabular">{r.value == null ? '—' : r.value.toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

const segTone = { ink: 'bg-ink', grey: 'bg-g-300', hatch: 'hatch bg-white', light: 'bg-g-100' };
export function SegmentBar({ parts, label, className }: { parts: { value: number; tone: keyof typeof segTone; label: string }[]; label: string; className?: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(', ')}`} className={cx('flex h-3 w-full gap-1 overflow-hidden', className)}>
      {parts.map((p) => p.value > 0 && <span key={p.label} className={cx('h-full rounded-full', segTone[p.tone])} style={{ width: `${(p.value / total) * 100}%` }} />)}
    </div>
  );
}

export function MiniBars({ values, label, highlightLast }: { values: number[]; label: string; highlightLast?: boolean }) {
  const max = Math.max(...values, 1);
  return (
    <div role="img" aria-label={label} className="flex h-12 items-end gap-1">
      {values.map((v, i) => (
        <span key={i} className={cx('w-2.5 rounded-full', highlightLast && i === values.length - 1 ? 'bg-ink' : i % 3 === 0 ? 'hatch bg-white' : 'bg-g-300')} style={{ height: `${Math.max(22, (v / max) * 100)}%` }} />
      ))}
    </div>
  );
}
