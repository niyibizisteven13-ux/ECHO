import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Read every --name: #hex token from tokens.css. */
const css = readFileSync(join(__dirname, '..', 'tokens.css'), 'utf8');
const T: Record<string, string> = {};
for (const m of css.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-f]{6})(?:[0-9a-f]{2})?\s*;/gi)) T[m[1]] = m[2];

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
/** WCAG 2.1 contrast ratio. */
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const SURFACES = ['--color-bg', '--color-surface-1', '--color-surface-2', '--color-surface-3'];
const TEXT = ['--color-text', '--color-text-muted', '--color-text-subtle', '--color-text-soft', '--color-accent', '--color-info', '--color-link', '--color-solve', '--color-warn', '--color-danger', '--color-accent-text', '--color-warn-text', '--color-danger-text'];

describe('design tokens', () => {
  it('has every token the tests need', () => {
    for (const k of [...SURFACES, ...TEXT, '--color-on-accent', '--color-yes', '--color-maybe', '--color-no']) expect(T[k], k).toMatch(/^#/);
  });
  it.each(TEXT)('%s passes AA (4.5:1) on every surface', (t) => {
    for (const s of SURFACES) expect(contrast(T[t], T[s]), `${t} on ${s}`).toBeGreaterThanOrEqual(4.5);
  });
  it('text on the accent button passes AA', () => {
    expect(contrast(T['--color-on-accent'], T['--color-accent'])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['--color-yes', '--color-maybe', '--color-no'])('white marks on %s pass AA', (t) => {
    expect(contrast('#ffffff', T[t])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['--card-1', '--card-2', '--card-3'])('white text on text card %s passes AA', (t) => {
    expect(contrast('#ffffff', T[t])).toBeGreaterThanOrEqual(4.5);
  });
  it('black text on the white card, and on the Solve green, passes AA', () => {
    expect(contrast('#000000', T['--card-4'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(T['--color-on-solve'], T['--color-solve'])).toBeGreaterThanOrEqual(4.5);
  });
  it('Oasis studio: ink and muted text pass AA on the paper', () => {
    for (const t of ['--oasis-ink', '--oasis-muted']) for (const s of ['--oasis-paper', '--oasis-card']) expect(contrast(T[t], T[s]), `${t} on ${s}`).toBeGreaterThanOrEqual(4.5);
  });
  it('only black, white, greys, one green and one blue', () => {
    const sat = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
    const coloured = [...new Set(Object.entries(T).filter(([k, v]) => !k.startsWith('--brand-') && sat(v) > 12).map(([, v]) => v.toLowerCase()))];
    expect(coloured.sort()).toEqual(['#15803d', '#22c55e', '#4ca3ff'].sort());
  });
  it('the logo has exactly three brand colours, and only logos use them', () => {
    expect(Object.keys(T).filter((k) => k.startsWith('--brand-'))).toHaveLength(3);
    const ui = readFileSync(join(__dirname, '..', 'ui.css'), 'utf8');
    expect(ui).not.toMatch(/--brand-/);
  });
  it('tap targets are at least 44px', () => {
    expect(parseInt(css.match(/--tap:\s*(\d+)px/)![1], 10)).toBeGreaterThanOrEqual(44);
  });
});
