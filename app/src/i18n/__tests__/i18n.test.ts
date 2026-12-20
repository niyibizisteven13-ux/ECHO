import { describe, expect, it } from 'vitest';
import { en } from '../en';
import { CATALOGS, ENABLED, translate } from '../index';

const keys = Object.keys(en);

describe('translations', () => {
  it('only uses keys that exist in English', () => {
    for (const [loc, cat] of Object.entries(CATALOGS)) for (const k of Object.keys(cat)) expect(keys, `${loc}: ${k}`).toContain(k);
  });
  it('keeps the same {values} as English', () => {
    for (const cat of Object.values(CATALOGS)) for (const [k, s] of Object.entries(cat)) {
      const vars = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
      expect(vars(s as string), k).toBe(vars(en[k as keyof typeof en]));
    }
  });
  it('turns a language on only when every word is there', () => {
    for (const l of ENABLED) expect(keys.filter((k) => !CATALOGS[l][k as keyof typeof en]), l).toEqual([]);
  });
  it('falls back to English and fills values', () => {
    expect(translate('rw', 'tab.home')).toBe('Home');
    expect(translate('fr', 'tab.home')).toBe('Accueil');
  });
  it('has no phone numbers or emails in any copy', () => {
    for (const cat of Object.values(CATALOGS)) for (const s of Object.values(cat)) expect(s).not.toMatch(/\+?\d{9,}|@\w+\.\w+/);
  });
});
