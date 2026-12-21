import { describe, expect, it } from 'vitest';
import { posterName, SEEDS } from '@/lib/problems';

describe('posterName', () => {
  it('shows the credited source first, then the person who posted', () => {
    expect(posterName({ source: { name: 'Partner org' }, by: { name: 'Aline' } })).toBe('Partner org');
    expect(posterName({ by: { name: 'Aline Uwase' } })).toBe('Aline Uwase');
  });
  it('uses the phone profile name for an old post made on this phone', () => {
    expect(posterName({}, 'Steven')).toBe('Steven');
    expect(posterName({})).toBeUndefined();
  });
  it('every sample post has a name, never "Someone"', () => {
    for (const s of SEEDS) expect(posterName(s)).toBeTruthy();
  });
});
