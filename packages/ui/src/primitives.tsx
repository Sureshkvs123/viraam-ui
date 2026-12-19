import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type HTMLAttributes } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'inverseOutline';
const variants: Record<BtnVariant, string> = {
  primary: 'bg-ink text-white hover:bg-g-800 shadow-lift',
  secondary: 'bg-white text-ink border-2 border-ink hover:bg-g-50',
  ghost: 'bg-g-100 text-ink hover:bg-g-200',
  inverse: 'bg-white text-ink hover:bg-g-100',
  inverseOutline: 'bg-transparent text-white border-2 border-white/80 hover:bg-white/10',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: BtnVariant; size?: 'md' | 'lg'; full?: boolean; icon?: ReactNode }
export function Button({ variant = 'primary', size = 'lg', full, icon, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-3 rounded-[22px] text-center font-semibold transition-[transform,background-color,opacity] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40',
        size === 'lg' ? 'min-h-[4rem] px-7 py-3 text-lg' : 'min-h-[3rem] px-5 py-2 text-base',
        full && 'w-full', variants[variant], className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export const buttonClass = (variant: BtnVariant = 'primary', full = true) =>
  cx('inline-flex min-h-[4rem] items-center justify-center gap-3 rounded-[22px] px-7 py-3 text-center text-lg font-semibold transition-[transform,background-color] active:scale-[0.98]', full && 'w-full', variants[variant]);

export function IconButton({ label, tone = 'light', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: 'light' | 'dark' | 'white' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cx(
        'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-[transform,background-color] duration-150 active:scale-95',
        tone === 'light' && 'bg-g-100 text-ink hover:bg-g-200',
        tone === 'white' && 'bg-white text-ink shadow-soft hover:bg-g-50',
        tone === 'dark' && 'bg-white/10 text-white hover:bg-white/20',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ dark, className, children, ...rest }: HTMLAttributes<HTMLDivElement> & { dark?: boolean }) {
  return <div {...rest} className={cx('rounded-card p-5', dark ? 'on-dark bg-ink text-white' : 'bg-white shadow-soft', className)}>{children}</div>;
}

type ChipTone = 'grey' | 'black' | 'outline' | 'hatch' | 'ghost';
const chipTones: Record<ChipTone, string> = {
  grey: 'bg-g-100 text-ink',
  black: 'bg-ink text-white',
  outline: 'border-[1.5px] border-ink bg-white text-ink',
  hatch: 'hatch border-[1.5px] border-ink bg-white text-ink',
  ghost: 'bg-white/15 text-white',
};
export function Chip({ tone = 'grey', icon, className, children, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: ChipTone; icon?: ReactNode }) {
  return <span {...rest} className={cx('inline-flex items-center gap-1.5 rounded-chip px-2.5 py-1 text-micro font-semibold', chipTones[tone], className)}>{icon}{children}</span>;
}

export function Poster({ children, invert }: { children: ReactNode; invert?: boolean }) {
  return <span className={cx('inline-block rounded-xl px-3 pb-1 pt-0.5', invert ? 'bg-white text-ink' : 'bg-ink text-white')}>{children}</span>;
}

export function PosterTitle({ words, invert, className }: { words: string; invert?: boolean; className?: string }) {
  const parts = words.split('|');
  return (
    <p aria-hidden className={cx('font-display text-[2.5rem] font-extrabold uppercase leading-[1.08] tracking-tight', className)}>
      {parts.map((w, i) => <span key={i} className="block">{i === 1 ? <Poster invert={invert}>{w}</Poster> : w}</span>)}
    </p>
  );
}

export function StepPill({ children }: { children: ReactNode }) {
  return <span className="inline-flex min-h-[2rem] items-center rounded-pill bg-ink px-3.5 text-micro font-bold text-white">{children}</span>;
}

export function Dots({ n, total, label }: { n: number; total: number; label?: string }) {
  return (
    <div role="img" aria-label={label ?? `${n} / ${total}`} className="flex items-center gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx('h-2 rounded-full transition-[width,background-color] duration-300', i === n - 1 ? 'w-7 bg-ink' : i < n ? 'w-2 bg-g-500' : 'w-2 bg-g-300')} />
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, testId, dark }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; testId?: string; dark?: boolean }) {
  return (
    <div className="flex min-h-[3.5rem] items-center gap-4">
      <div className="flex-1">
        <span className="block font-semibold">{label}</span>
        {description && <span className={cx('block text-small', dark ? 'text-white/70' : 'text-g-600')}>{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={() => onChange(!checked)}
        className={cx('relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200', checked ? (dark ? 'bg-white' : 'bg-ink') : dark ? 'bg-white/25' : 'bg-g-300')}
      >
        <span className={cx('absolute left-0 top-1 h-6 w-6 rounded-full shadow transition-transform duration-200', dark && checked ? 'bg-ink' : 'bg-white', checked ? 'translate-x-7' : 'translate-x-1')} />
      </button>
    </div>
  );
}

export const Field = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }>(
  function Field({ label, hint, error, className, id, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <div className={className}>
        <label htmlFor={fid} className="mb-2 block text-small font-semibold text-g-700">{label}</label>
        <input
          ref={ref}
          id={fid}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${fid}-d` : undefined}
          {...rest}
          className="min-h-[3.5rem] w-full rounded-tile border-[1.5px] border-g-200 bg-white px-4 text-body outline-none transition-colors focus:border-ink"
        />
        {error ? <p id={`${fid}-d`} role="alert" className="mt-1.5 text-small font-bold">✕ {error}</p> : hint ? <p id={`${fid}-d`} className="mt-1.5 text-small text-g-600">{hint}</p> : null}
      </div>
    );
  },
);

export function Segmented<V extends string>({ options, value, onChange, label, dark, testId, full }: {
  options: { value: V; label: string }[]; value: V; onChange: (v: V) => void; label: string; dark?: boolean; testId?: string; full?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} data-testid={testId} className={cx('flex flex-wrap gap-1 rounded-[26px] p-1', full ? 'w-full' : 'inline-flex', dark ? 'bg-white/10' : 'bg-g-100')}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            data-testid={testId ? `${testId}-${o.value}` : undefined}
            onClick={() => onChange(o.value)}
            className={cx(
              'min-h-[2.75rem] flex-1 whitespace-nowrap rounded-pill px-4 text-small font-semibold transition-[background-color,color] duration-200',
              on ? (dark ? 'bg-white text-ink' : 'bg-ink text-white') : dark ? 'text-white/80 hover:text-white' : 'text-g-700 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SectionTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-3 flex items-end justify-between gap-3', className)}>
      <h2 className="text-h3 font-bold">{children}</h2>
      {action}
    </div>
  );
}
