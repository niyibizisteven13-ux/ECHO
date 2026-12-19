import { describe, expect, it } from 'vitest';
import { acceptKit, back, choose, coachContext, decideTest, did, initState, kind, next, noReplies, phase, realityLabel, realityScore, testResult } from '../engine';
import { kitFallback, problemModel } from '@/brain/model';

const p = { title: 'Moto riders lose money because fuel prices change daily', body: 'They guess the price at each station.' };
const fresh = () => initState(p);

describe('solve engine', () => {
  it('starts at the Oasis plan', () => {
    expect(kind(fresh())).toBe('auto');
  });

  it('plan is short: Plan, Test, Build, Sell, Grow', () => {
    expect(fresh().plan).toEqual(['auto', 'test', 'build', 'sell', 'grow']);
  });

  it('accepting the plan fills in price, name and needs and moves to Test', () => {
    const a = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    expect(kind(a)).toBe('test');
    expect(a.venture.price).toBe(1000);
    expect(a.venture.name).toBeTruthy();
    expect(a.needs.length).toBe(2);
  });

  it('Test decides by itself from the taps', () => {
    let s = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    expect(testResult(s)).toBe('wait');
    s.talks = ['yes', 'yes', 'yes'];
    expect(testResult(s)).toBe('go');
    expect(kind(decideTest(s))).toBe('build');
    s.talks = ['yes', 'no', 'no', 'maybe', 'no'];
    expect(testResult(s)).toBe('more');
    const m = decideTest(s);
    expect(kind(m)).toBe('test2');
    s.talks = ['no', 'no', 'no', 'no', 'no'];
    expect(kind(decideTest(s))).toBe('pivot');
    s = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    expect(kind(noReplies(s))).toBe('share2');
  });

  it('pivot can send you back to Test', () => {
    let s = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    s.talks = ['no', 'no', 'no'];
    s = decideTest(s);
    expect(kind(s)).toBe('pivot');
    expect(kind(choose(s, 'again'))).toBe('test');
  });

  it('I did it flips share2 to what happened, and back returns to the action', () => {
    let s = noReplies(acceptKit(fresh(), kitFallback(p, problemModel(p))));
    expect(phase(s)).toBe('do');
    s = did(s);
    expect(phase(s)).toBe('res');
    s = back(s);
    expect(phase(s)).toBe('do');
    expect(kind(choose(did(s), 'ok'))).toBe('build');
  });

  it('finishing the last mission marks the journey done', () => {
    let s = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    for (let i = 0; i < 40 && !s.done; i++) s = next(s);
    expect(s.done).toBe(true);
  });

  it('reality score grows with proof', () => {
    const s = fresh();
    expect(realityLabel(realityScore(s)).weak).toBe(true);
    s.talks = ['yes', 'yes', 'yes', 'maybe'];
    s.metoo = 4;
    s.yes10 = 6;
    expect(realityScore(s)).toBeGreaterThanOrEqual(75);
  });
});

describe('coachContext', () => {
  it('counts talks and money for Oasis', () => {
    const p = { title: 'Moto riders lose money because fuel prices change daily' };
    let s = initState(p);
    s = { ...s, talks: ['yes', 'no', 'yes'], sales: [1000, 1000], expenses: [300] };
    const c = coachContext(s, p);
    expect(c.step).toBe('auto');
    expect(c.talks).toEqual({ yes: 2, maybe: 0, no: 1 });
    expect(c.sold).toBe(2000);
    expect(c.spent).toBe(300);
  });
});
