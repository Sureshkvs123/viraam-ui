import { Delete } from 'lucide-react';
import { cx } from './primitives';

const nf = new Intl.NumberFormat('en-IN');
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatINR(paise: number, decimals = false) {
  const r = paise / 100;
  return '₹' + (decimals ? nf2.format(r) : nf.format(Math.round(r)));
}

export const rupeesToPaise = (s: string) => Math.round(parseFloat(s || '0') * 100) || 0;

export function applyKey(cur: string, k: string): string {
  if (k === 'back') return cur.slice(0, -1);
  if (k === '.') return cur.includes('.') ? cur : (cur || '0') + '.';
  const [i, d] = cur.split('.');
  if (d !== undefined && d.length >= 2) return cur;
  if (d === undefined && i.length >= 7) return cur;
  if (cur === '0') return k;
  return cur + k;
}

const sizes = { xl: 'text-amount', lg: 'text-[3.25rem] leading-none', md: 'text-[2.25rem] leading-none', sm: 'text-[1.5rem] leading-none' };

export function AmountDisplay({ rupees, paise, typing, size = 'xl', dark, label, testId }: {
  rupees?: string; paise?: number; typing?: boolean; size?: keyof typeof sizes; dark?: boolean; label?: string; testId?: string;
}) {
  const str = rupees ?? (paise !== undefined ? (paise / 100).toFixed(2) : '0');
  const [int, dec] = str.split('.');
  const intFmt = nf.format(Number(int || '0'));
  const decStr = dec === undefined ? '.00' : `.${dec.padEnd(2, '0')}`;
  return (
    <div data-testid={testId} aria-label={label ?? `₹${intFmt}${decStr}`} role="img" className={cx('flex items-baseline font-display font-bold tracking-tight tabular', sizes[size])}>
      <span aria-hidden className="mr-1 text-[0.55em] font-semibold">₹</span>
      <span aria-hidden>{intFmt}</span>
      <span aria-hidden className={cx('font-medium', dark ? 'text-white/45' : 'text-g-400')}>{decStr}</span>
      {typing && <span aria-hidden className={cx('caret ml-1.5 inline-block h-[0.8em] w-[3px] self-center rounded', dark ? 'bg-white' : 'bg-ink')} />}
    </div>
  );
}

export function Money({ paise, className, dim = 'text-g-400' }: { paise: number; className?: string; dim?: string }) {
  const [i, d] = nf2.format(paise / 100).split('.');
  return <span className={cx('tabular', className)}>₹{i}<span className={dim}>.{d}</span></span>;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export function Keypad({ onKey, backLabel }: { onKey: (k: string) => void; backLabel: string }) {
  return (
    <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Keypad">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          data-testid={`keypad-${k === '.' ? 'dot' : k}`}
          aria-label={k === 'back' ? backLabel : k === '.' ? 'decimal point' : k}
          onClick={() => onKey(k)}
          className="flex min-h-[3.75rem] items-center justify-center rounded-key bg-white font-display text-[1.75rem] font-semibold shadow-soft transition-[transform,background-color] duration-100 active:scale-95 active:bg-g-100"
        >
          {k === 'back' ? <Delete size={26} strokeWidth={1.8} /> : k}
        </button>
      ))}
    </div>
  );
}
