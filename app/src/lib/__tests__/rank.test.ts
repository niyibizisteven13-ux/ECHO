import { describe, expect, it } from 'vitest';
import { rankForYou, SEEN_AFTER } from '@/lib/rank';

const now = 1_800_000_000_000;
const DAY = 86_400_000;
const post = (id: string, at: number, category = 'water', area = 'Kigali') => ({ id, at, category, area });
const ctx = (o: Partial<Parameters<typeof rankForYou>[1]> = {}) => ({ topics: [], seen: {}, now, ...o });
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe('For you order', () => {
  it('puts new posts first and keeps the given order on a tie', () => {
    expect(ids(rankForYou([post('old', now - 30 * DAY), post('new', now - 1000)], ctx()))).toEqual(['new', 'old']);
    expect(ids(rankForYou([post('a', 8), post('b', 9), post('c', 7)], ctx()))).toEqual(['a', 'b', 'c']);
  });
  it('lifts a followed topic and the person\'s area over a slightly newer post', () => {
    const xs = [post('new', now - DAY, 'food', 'Musanze'), post('mine', now - 3 * DAY, 'water', 'Huye')];
    expect(ids(rankForYou(xs, ctx({ topics: ['water'] })))[0]).toBe('mine');
    expect(ids(rankForYou(xs, ctx({ area: 'huye' })))[0]).toBe('mine');
  });
  it('drops posts seen on an earlier visit, but a quick reload changes nothing', () => {
    const xs = [post('a', now - 1000), post('b', now - 2000)];
    expect(ids(rankForYou(xs, ctx({ seen: { a: now - SEEN_AFTER - 1 } })))).toEqual(['b', 'a']);
    expect(ids(rankForYou(xs, ctx({ seen: { a: now - 60_000 } })))).toEqual(['a', 'b']);
  });
});
