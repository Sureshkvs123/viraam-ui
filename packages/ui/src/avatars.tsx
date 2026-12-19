import { Check, Plus } from 'lucide-react';
import { cx } from './primitives';

const tones = [
  'bg-ink text-white',
  'bg-g-200 text-ink',
  'hatch-light bg-white text-ink border-[1.5px] border-ink',
  'bg-white text-ink border-[1.5px] border-g-300',
  'bg-g-700 text-white',
  'bg-g-100 text-ink',
];
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const toneFor = (name: string) => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return tones[h % tones.length];
};

export function Avatar({ name, size = 64, selected, className }: { name: string; size?: number; selected?: boolean; className?: string }) {
  return (
    <span className={cx('relative inline-flex shrink-0', className)}>
      <span aria-hidden className={cx('inline-flex items-center justify-center font-display font-bold', toneFor(name))} style={{ width: size, height: size, fontSize: size * 0.34, borderRadius: size * 0.34 }}>
        {initials(name)}
      </span>
      {selected && (
        <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-white ring-[3px] ring-paper">
          <Check size={14} strokeWidth={3.2} />
        </span>
      )}
    </span>
  );
}

export function AvatarRow({ people, selected, onSelect, onAdd, addLabel, label }: {
  people: { id: string; name: string }[]; selected?: string; onSelect: (id: string) => void; onAdd?: () => void; addLabel?: string; label: string;
}) {
  return (
    <ul aria-label={label} className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-2 pt-2">
      {onAdd && (
        <li>
          <button type="button" onClick={onAdd} data-testid="avatar-add" className="flex w-[4.75rem] flex-col items-center gap-2 transition-transform active:scale-95">
            <span className="flex h-16 w-16 items-center justify-center rounded-[22px] border-2 border-dashed border-g-400 bg-white"><Plus size={26} /></span>
            <span className="text-micro font-semibold">{addLabel}</span>
          </button>
        </li>
      )}
      {people.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            aria-pressed={selected === p.id}
            onClick={() => onSelect(p.id)}
            data-testid={`avatar-${p.id}`}
            className="flex w-[4.75rem] flex-col items-center gap-2 transition-transform active:scale-95"
          >
            <Avatar name={p.name} selected={selected === p.id} />
            <span className="line-clamp-2 text-center text-micro font-semibold">{p.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
