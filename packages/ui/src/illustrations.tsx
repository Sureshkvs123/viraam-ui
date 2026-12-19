import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { title?: string };
const base = (p: P) => ({
  viewBox: '0 0 200 200', fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  'aria-hidden': p.title ? undefined : true, role: p.title ? 'img' : undefined, ...p,
});

export function IlloPhone(p: P) {
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <rect x="62" y="22" width="78" height="152" rx="18" />
      <path d="M90 36h22" />
      <circle cx="101" cy="158" r="5" />
      <path d="M101 62l26 10v20c0 20-12 32-26 38-14-6-26-18-26-38V72z" />
      <path d="M90 96l8 8 15-17" />
      <path d="M32 58h12M38 52v12M160 40l12-7M163 56l13 0M150 132c12 0 20 8 20 20" />
      <path d="M24 186q18-10 36 0t36 0 36 0 36 0" strokeWidth={2} />
    </svg>
  );
}

export function IlloCoins(p: P) {
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <ellipse cx="78" cy="154" rx="42" ry="12" />
      <path d="M36 154v-14M120 154v-14" />
      <ellipse cx="78" cy="140" rx="42" ry="12" />
      <path d="M36 140v-14M120 140v-14" />
      <ellipse cx="78" cy="126" rx="42" ry="12" />
      <circle cx="142" cy="78" r="36" />
      <circle cx="142" cy="78" r="27" strokeWidth={2} />
      <path d="M131 64h22M131 73h22M136 64c14 0 14 18 0 18h-4l18 17" />
      <path d="M40 60l8 8M48 60l-8 8M176 140h10M181 135v10" strokeWidth={2} />
    </svg>
  );
}

export function IlloHands(p: P) {
  const hand = 'M14 156c22-4 36-14 48-30 6-8 17-7 19 2 1 6-2 11-8 17l24-4c11-2 16 10 6 16l-31 18c-14 8-32 11-58 12';
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <path d={hand} />
      <path d={hand} transform="translate(200 0) scale(-1 1)" />
      <circle cx="100" cy="78" r="26" />
      <path d="M91 67h18M91 75h18M95 67c11 0 11 15 0 15h-3l14 13" />
      <path d="M100 38V26M70 48l-8-9M130 48l8-9" />
    </svg>
  );
}

export function IlloPause(p: P) {
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <circle cx="104" cy="96" r="58" />
      <circle cx="104" cy="96" r="72" strokeDasharray="2 9" strokeWidth={2} />
      <path d="M90 74v44M118 74v44" strokeWidth={9} />
      <path d="M160 46c8 6 12 15 12 25M170 34c13 10 19 24 19 40" />
      <path d="M22 142c0 20 15 36 35 36l8-13-13-11-9 6c-7-4-11-9-15-16l7-9-11-13z" />
    </svg>
  );
}

export function IlloBell(p: P) {
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <path d="M68 134v-34c0-22 14-38 32-38s32 16 32 38v34l12 14H56z" />
      <path d="M90 156c3 10 17 10 20 0M100 62v-10" />
      <path d="M142 38h16l-16 16h16M166 18h11l-11 11h11" />
      <path d="M36 178h128" strokeWidth={2} />
      <circle cx="40" cy="70" r="6" strokeWidth={2} />
    </svg>
  );
}

export function IlloShield(p: P) {
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <path d="M100 26l56 20v42c0 42-26 66-56 80-30-14-56-38-56-80V46z" />
      <path d="M100 44l40 14v30c0 30-18 48-40 58" strokeWidth={2} strokeDasharray="3 7" />
      <path d="M76 98l17 17 33-36" strokeWidth={5} />
      <path d="M20 40l10 6M180 40l-10 6M24 120h12M164 120h12" />
    </svg>
  );
}

export function IlloKey(p: P) {
  return (
    <svg {...base(p)}>
      {p.title && <title>{p.title}</title>}
      <circle cx="70" cy="100" r="34" />
      <circle cx="70" cy="100" r="12" />
      <path d="M104 100h70M150 100v22M168 100v14" />
      <rect x="30" y="30" width="140" height="140" rx="30" strokeDasharray="2 8" strokeWidth={2} />
    </svg>
  );
}

export function Doodles({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth={1.4} className={className}>
      <circle cx="150" cy="50" r="34" />
      <circle cx="150" cy="50" r="50" strokeDasharray="2 6" />
      <path d="M18 162q14-18 28 0t28 0" />
      <path d="M38 38l7 7m0-7l-7 7" />
      <circle cx="96" cy="120" r="3" />
    </svg>
  );
}
