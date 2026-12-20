import { describe, expect, it } from 'vitest';
import type { SolveState } from '@/solve/engine';
import { funnel } from '../funnel';

const st = (o: Partial<SolveState>) => ({ talks: [], yes10: 0, sales: [], done: false, ...o }) as unknown as SolveState;

describe('impact funnel', () => {
  it('counts only what happened', () => {
    expect(funnel([], [])).toEqual({ posted: 0, confirmed: 0, started: 0, tested: 0, solved: 0 });
  });
  it('confirms a problem at 5 me too', () => {
    expect(funnel([{ affected: 4 }, { affected: 5 }, { affected: 30 }], []).confirmed).toBe(2);
  });
  it('tests on the first yes, solves on a first sale or a finished fix', () => {
    const f = funnel([], [null, st({ talks: ['no', 'yes'] }), st({ talks: ['maybe'], sales: [500] }), st({ done: true }), st({ talks: ['no'] })]);
    expect(f).toEqual({ posted: 0, confirmed: 0, started: 5, tested: 1, solved: 2 });
  });
  it('does not break on older saved states missing fields', () => {
    const old = { done: true, pi: 0, plan: [] } as unknown as SolveState;
    expect(funnel([], [old])).toEqual({ posted: 0, confirmed: 0, started: 1, tested: 0, solved: 1 });
  });
});
