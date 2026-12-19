import { describe, expect, it } from 'vitest';
import { acceptKit, back, choose, coachContext, did, initState, kind, next, phase, realityLabel, realityScore } from '../engine';
import { kitFallback, problemModel } from '@/brain/model';

const p = { title: 'Moto riders lose money because fuel prices change daily', body: 'They guess the price at each station.' };
const fresh = () => initState(p);

describe('solve engine', () => {
  it('starts at the Oasis plan', () => {
    expect(kind(fresh())).toBe('auto');
  });

  it('accepting the plan removes idea and name and moves on', () => {
    const s = fresh();
    const before = s.plan.length;
    const a = acceptKit(s, kitFallback(p, problemModel(p)));
    expect(a.plan.length).toBe(before - 2);
    expect(a.plan).not.toContain('idea');
    expect(kind(a)).toBe('share');
    expect(a.venture.price).toBe(1000);
    expect(a.needs.length).toBe(2);
  });

  it('I did it flips to what happened, and back returns to the action', () => {
    let s = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    expect(phase(s)).toBe('do');
    s = did(s);
    expect(phase(s)).toBe('res');
    s = back(s);
    expect(phase(s)).toBe('do');
  });

  it('no answer after sharing adds another share step; not a problem adds rethink', () => {
    let s = did(acceptKit(fresh(), kitFallback(p, problemModel(p))));
    const len = s.plan.length;
    const a = choose(s, 'weak');
    expect(kind(a)).toBe('share2');
    expect(a.plan.length).toBe(len + 1);
    expect(kind(choose(s, 'bad'))).toBe('rethink');
    s = choose(s, 'ok');
    expect(kind(s)).toBe('talk');
  });

  it('mixed talks add a second round, then pivot', () => {
    let s = acceptKit(fresh(), kitFallback(p, problemModel(p)));
    s = next(s); // talk
    expect(kind(s)).toBe('talk');
    s = choose(s, 'weak');
    expect(kind(s)).toBe('talk2');
    s = choose(s, 'weak');
    expect(kind(s)).toBe('pivot');
    const again = choose(s, 'again');
    expect(kind(again)).toBe('talk');
    expect(phase(again)).toBe('do');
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
