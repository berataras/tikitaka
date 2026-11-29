import type { en } from './dictionary';

export type TKey = keyof typeof en;

export type TLang = 'en' | 'tr';

export type TVars = Record<string, string | number>;

export type TTranslate = (key: TKey, vars?: TVars) => string;

export interface II18n {
  lang: TLang;
  t: TTranslate;
  setLang: (lang: TLang) => void;
}
