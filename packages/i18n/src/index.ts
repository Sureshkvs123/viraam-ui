import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type MessageKey } from './en';
import { te } from './te';
import { hi } from './hi';

export type Lang = 'en' | 'te' | 'hi';
export const LANGS: { code: Lang; native: string; english: string }[] = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
];
export const messages: Record<Lang, Partial<Record<MessageKey, string>>> = { en, te, hi };
export const SPEECH_LANG: Record<Lang, string> = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' };

const STORE = 'viraam.lang';
type Vars = Record<string, string | number>;
export type T = (key: MessageKey | string, vars?: Vars) => string;

export function translate(lang: Lang, key: string, vars?: Vars): string {
  const raw = messages[lang][key as MessageKey] ?? en[key as MessageKey] ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : raw;
}

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: T }
const I18nCtx = createContext<Ctx | null>(null);

const initial = (): Lang => {
  const s = typeof localStorage !== 'undefined' ? localStorage.getItem(STORE) : null;
  return s === 'te' || s === 'hi' || s === 'en' ? s : 'en';
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(STORE, l);
    setLangState(l);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    const onStorage = (e: StorageEvent) => e.key === STORE && e.newValue && setLangState(e.newValue as Lang);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [lang]);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (k, v) => translate(lang, k, v) }), [lang, setLang]);
  return createElement(I18nCtx.Provider, { value }, children);
}

export function useI18n() {
  const c = useContext(I18nCtx);
  if (!c) throw new Error('useI18n must be used inside <I18nProvider>');
  return c;
}

export { en };
export type { MessageKey };
