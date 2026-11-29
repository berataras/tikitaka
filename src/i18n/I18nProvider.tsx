import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { DICT } from './dictionary';
import type { TLang } from './i18n.types';
import type { II18n } from './i18n.types';

const KEY = 'tikitaka-lang';

const isLang = (v: unknown): v is TLang => v === 'en' || v === 'tr';

function readLang(): TLang {
  try {
    const saved = localStorage.getItem(KEY);
    return isLang(saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

const I18nContext = createContext<II18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState(readLang);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const value = useMemo<II18n>(() => ({
    lang,
    t: (key, vars = {}) => (DICT[lang][key] ?? DICT.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : '')),
    setLang: (next) => {
      try { localStorage.setItem(KEY, next); } catch {}
      setLangState(next);
    },
  }), [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
