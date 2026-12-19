import { ArrowRight, Flag } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { orderedReasons } from '@viraam/api';
import { Avatar } from './avatars';
import { Money } from './money';
import { cx } from './primitives';

export function ReasonList({ p, dark, testId }: { p: { evidence: string[]; flags?: string[] }; dark?: boolean; testId?: string }) {
  const { t } = useI18n();
  const flags = new Set(p.flags ?? []);
  return (
    <ul className="space-y-2.5" data-testid={testId}>
      {orderedReasons(p).map((code) => (
        <li key={code} className={cx('flex items-start gap-3', flags.has(code) && 'font-bold')}>
          {flags.has(code)
            ? <Flag size={18} className="mt-1 shrink-0" aria-hidden />
            : <span aria-hidden className={cx('mt-2.5 h-2 w-2 shrink-0 rounded-full', dark ? 'bg-white' : 'bg-ink')} />}
          <span>{t(flags.has(code) ? `flag.${code}` : `ev.${code}`)}<span className={cx('block font-mono text-[0.7rem] font-medium', dark ? 'text-white/50' : 'text-g-500')}>{code}</span></span>
        </li>
      ))}
    </ul>
  );
}

export function PayeeLine({ paise, name, vpa, dark }: { paise: number; name: string; vpa: string; dark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Money paise={paise} className="font-display text-h2 font-bold" dim={dark ? 'text-white/45' : 'text-g-400'} />
      <ArrowRight size={20} aria-hidden />
      <span className="flex items-center gap-2.5">
        <Avatar name={name} size={40} />
        <span className="leading-tight"><span className="block break-all font-semibold">{name}</span>{name !== vpa && <span className={cx('block font-mono text-micro', dark ? 'text-white/60' : 'text-g-600')}>{vpa}</span>}</span>
      </span>
    </div>
  );
}
