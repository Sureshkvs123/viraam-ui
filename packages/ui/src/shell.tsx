import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { SPEECH_LANG, LANGS, useI18n, type Lang } from '@viraam/i18n';
import { cx, Segmented } from './primitives';

interface Base { base: string; siblings: { payer: string; trusted: string; console: string }; inHub: boolean }
const BaseCtx = createContext<Base>({ base: '', siblings: { payer: '', trusted: '', console: '' }, inHub: false });

export function AppBase({ value, children }: { value: Base; children: ReactNode }) {
  return <BaseCtx.Provider value={value}>{children}</BaseCtx.Provider>;
}
export const useBase = () => useContext(BaseCtx);

export function useGo() {
  const { base } = useBase();
  const nav = useNavigate();
  return useCallback((to: string, opts?: NavigateOptions) => nav(base + to, opts), [base, nav]);
}

export function useActivePath() {
  const { base } = useBase();
  return useLocation().pathname.slice(base.length) || '/';
}

export function MobileShell({ children, dark, testId }: { children: ReactNode; dark?: boolean; testId?: string }) {
  const { inHub } = useBase();
  return (
    <div className="min-h-screen bg-g-200 md:py-8">
      {inHub && (
        <Link to="/" className="fixed left-6 top-6 z-50 hidden items-center gap-2 rounded-pill bg-white px-4 py-2 text-small font-semibold shadow-soft md:inline-flex" data-testid="back-to-demo-index">
          <ArrowLeft size={16} /> Demo index
        </Link>
      )}
      <div
        data-testid={testId}
        className={cx(
          'relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col overflow-hidden md:min-h-[860px] md:rounded-[52px] md:border-[10px] md:border-ink md:shadow-lift',
          dark ? 'on-dark bg-ink text-white' : 'bg-paper text-ink',
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function TopBar({ left, title, right }: { left?: ReactNode; title?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-center gap-3 px-5 pb-3 pt-5">
      <div className="flex min-w-12 items-center">{left}</div>
      <h1 className="flex-1 text-center text-h3 font-bold">{title}</h1>
      <div className="flex min-w-12 items-center justify-end gap-2">{right}</div>
    </header>
  );
}

export function BottomNav({ items, label }: { items: { to: string; label: string; icon: LucideIcon; testId: string }[]; label: string }) {
  const active = useActivePath();
  const { base } = useBase();
  return (
    <nav aria-label={label} className="sticky bottom-0 z-20 mt-auto border-t border-g-200 bg-white/90 px-2 pb-2 pt-1.5 backdrop-blur-xl">
      <ul className="flex">
        {items.map((it) => {
          const on = active.startsWith(it.to);
          return (
            <li key={it.to} className="flex-1">
              <Link to={base + it.to} aria-current={on ? 'page' : undefined} data-testid={it.testId} className="flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5">
                <it.icon size={24} strokeWidth={on ? 2.4 : 1.7} aria-hidden />
                <span className={cx('text-[0.75rem]', on ? 'font-bold' : 'font-medium text-g-600')}>{it.label}</span>
                <span aria-hidden className={cx('mt-0.5 h-1.5 w-1.5 rounded-full transition-colors', on ? 'bg-ink' : 'bg-transparent')} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function LangSwitch({ dark, testId = 'lang-switch' }: { dark?: boolean; testId?: string }) {
  const { lang, setLang, t } = useI18n();
  return <Segmented label={t('common.language')} value={lang} onChange={(v) => setLang(v as Lang)} options={LANGS.map((l) => ({ value: l.code, label: l.native }))} dark={dark} testId={testId} />;
}

export function speak(text: string, lang: Lang) {
  const s = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!s) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = SPEECH_LANG[lang];
  u.rate = 0.92;
  s.speak(u);
}

export function createStore<T extends object>(key: string, defaults: T) {
  let state: T = defaults;
  try { state = { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? '{}') }; } catch { /* default */ }
  const subs = new Set<() => void>();
  const set = (patch: Partial<T> | ((s: T) => Partial<T>)) => {
    state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
    localStorage.setItem(key, JSON.stringify(state));
    subs.forEach((f) => f());
  };
  const use = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state);
  return { use, set, get: () => state, reset: () => set(defaults) };
}

const dtf = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const tf = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
export const fmtDateTime = (ms: number) => dtf.format(ms);
export const fmtTime = (ms: number) => tf.format(ms);
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
