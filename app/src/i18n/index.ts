import { useLocal } from '@/lib/bus';
import { en, type Key } from './en';
import { fr } from './fr';
import { rw } from './rw';

export type Locale = 'en' | 'rw' | 'fr';
export const CATALOGS: Record<Locale, Partial<Record<Key, string>>> = { en, rw, fr };

/**
 * Languages people can pick. A language is turned on only when the whole app reads its words from these files
 * and a native speaker has checked them; until then everyone sees English.
 */
export const ENABLED: Locale[] = ['en'];

const LANG = 'echo:lang';
const readLocale = (): Locale => {
  try { const l = localStorage.getItem(LANG) as Locale | null; return l && ENABLED.includes(l) ? l : 'en'; } catch { return 'en'; }
};

/** The words for a key in a language, with {values} filled in. Falls back to English. */
export function translate(locale: Locale, key: Key, vars?: Record<string, string | number>): string {
  const s = CATALOGS[locale][key] ?? en[key];
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/** English on the server and the first draw (no hydration mismatch), then the phone's language. */
export function useT() {
  const locale = useLocal(readLocale, 'en' as Locale);
  return (key: Key, vars?: Record<string, string | number>) => translate(locale, key, vars);
}

/** For server components and tests. */
export const t = (key: Key, vars?: Record<string, string | number>) => translate('en', key, vars);
