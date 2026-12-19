import { Ban, Check, Flag, HelpCircle, Lock, ShieldX, Timer, type LucideIcon } from 'lucide-react';
import { cx } from './primitives';

export type DisplayOutcome = 'ALLOW' | 'STEP_UP' | 'HOLD' | 'REJECTED' | 'STOPPED' | 'UNATTESTED';

export function displayOutcome(p: { outcome: string; status: string }): DisplayOutcome {
  if (p.status === 'DECLINED') return 'STOPPED';
  return p.outcome as DisplayOutcome;
}

const CFG: Record<DisplayOutcome, { label: string; cls: string; Icon: LucideIcon }> = {
  ALLOW: { label: 'ALLOW', cls: 'bg-g-100 text-ink', Icon: Check },
  STEP_UP: { label: 'STEP UP', cls: 'border-2 border-ink bg-white text-ink', Icon: Timer },
  HOLD: { label: 'HOLD', cls: 'bg-ink text-white', Icon: Lock },
  REJECTED: { label: 'REJECTED', cls: 'hatch border-2 border-ink bg-white text-ink', Icon: ShieldX },
  STOPPED: { label: 'STOPPED', cls: 'hatch border-2 border-ink bg-white text-ink', Icon: Ban },
  UNATTESTED: { label: 'UNATTESTED', cls: 'border-2 border-dashed border-g-500 bg-white text-g-700', Icon: HelpCircle },
};

export function OutcomeBadge({ outcome, size = 'md', testId }: { outcome: DisplayOutcome; size?: 'sm' | 'md' | 'lg'; testId?: string }) {
  const c = CFG[outcome] ?? CFG.UNATTESTED;
  return (
    <span
      data-testid={testId}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill font-extrabold tracking-wide',
        size === 'sm' && 'px-2.5 py-0.5 text-[0.75rem]',
        size === 'md' && 'px-3 py-1 text-micro',
        size === 'lg' && 'px-4 py-2 text-body',
        c.cls,
      )}
    >
      <c.Icon size={size === 'lg' ? 18 : 14} strokeWidth={2.6} aria-hidden />
      {c.label}
    </span>
  );
}

export function EvidenceChip({ code, label, dark }: { code: string; label: string; dark?: boolean }) {
  return (
    <span className={cx('inline-flex flex-col rounded-chip px-3 py-2 text-left', dark ? 'bg-white/10' : 'bg-g-100')}>
      <span className="font-mono text-[0.7rem] font-semibold tracking-tight opacity-70">{code}</span>
      <span className="text-small font-semibold leading-snug">{label}</span>
    </span>
  );
}

export function FlagChip({ code, label }: { code: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-chip bg-ink px-3 py-2 text-white">
      <Flag size={16} aria-hidden />
      <span className="flex flex-col text-left">
        <span className="font-mono text-[0.7rem] font-semibold opacity-70">{code}</span>
        <span className="text-small font-semibold leading-snug">{label}</span>
      </span>
    </span>
  );
}
