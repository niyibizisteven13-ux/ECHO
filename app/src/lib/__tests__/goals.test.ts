import { describe, expect, it } from 'vitest';
import { GOALS } from '../goals';
import { goalsOf } from '../goalMatch';
import { SEEDS } from '../problems';

describe('Global Goals as topics', () => {
  it('has the 17 goals in order with short names', () => {
    expect(GOALS.map((g) => g.n)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    expect(GOALS.map((g) => g.short)).toEqual(['Poverty', 'Hunger', 'Health', 'Education', 'Equality', 'Water', 'Energy', 'Work', 'Innovation', 'Fairness', 'Cities', 'Consumption', 'Climate', 'Oceans', 'Land', 'Peace', 'Partnerships']);
    expect(new Set(GOALS.map((g) => g.id)).size).toBe(17);
  });
  it('puts a post under its topic first, then what its words say', () => {
    expect(goalsOf({ title: 'No clean water near the market', category: 'water' })[0]).toBe('water');
    expect(goalsOf({ title: 'Girls miss school during floods', category: 'education' })).toEqual(expect.arrayContaining(['education', 'equality', 'climate']));
    expect(goalsOf({ title: 'Hello', category: 'other' })).toEqual([]);
  });
  it('finds a goal for every sample post', () => {
    for (const p of SEEDS) expect(goalsOf(p).length, p.id).toBeGreaterThan(0);
  });
});
