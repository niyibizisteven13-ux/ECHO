import { describe, expect, it } from 'vitest';
import { addAnswers, businessPotential, effectiveOrigin, ladder, nextRung, problemConfidence, shouldStop, solutionEvidence, statusOf } from '../score';
import { emptyEvidence, emptySolution } from '../types';

const ev = (o = {}) => ({ ...emptyEvidence(), ...o });

describe('scores', () => {
  it('starts low for a lone community report and rises with confirmations', () => {
    const a = problemConfidence(ev(), 'community');
    const b = problemConfidence(ev({ affected: 18, interviews: 5 }), 'community');
    expect(a).toBeLessThan(25);
    expect(b).toBeGreaterThan(a + 25);
    expect(problemConfidence(ev({ affected: 18, interviews: 5, sources: 1 }), 'direct')).toBeLessThan(55); // 18 confirmed and 5 interviews is still early
    expect(problemConfidence(ev({ affected: 500 }), 'direct')).toBeLessThanOrEqual(100);
  });
  it('lowers confidence for open corrections', () => {
    expect(problemConfidence(ev({ affected: 10, corrections: 3 }), 'direct')).toBeLessThan(problemConfidence(ev({ affected: 10 }), 'direct'));
  });
  it('business potential needs willingness to pay, not only talk', () => {
    expect(businessPotential(ev({ affected: 40, interviews: 10 }))).toBe(0);
    expect(businessPotential(ev({ wouldPay: 4, wouldTest: 5, frequency: 'weekly' }))).toBeGreaterThan(50);
  });
  it('solution evidence counts behaviour, not words', () => {
    expect(solutionEvidence({ ...emptySolution(), asked: 5, yes: 5 })).toBeLessThanOrEqual(20);
    expect(solutionEvidence({ asked: 8, yes: 5, orders: 3, paid: 2, repeat: 1 })).toBeGreaterThan(70);
  });
  it('maps confidence to status words', () => {
    expect(statusOf(10)).toBe('REPORTED');
    expect(statusOf(30)).toBe('EARLY EVIDENCE');
    expect(statusOf(60)).toBe('CONFIRMED');
    expect(statusOf(90)).toBe('STRONG EVIDENCE');
  });
  it('keeps the Community report label until three affected people confirm', () => {
    expect(effectiveOrigin('community', ev({ affected: 2 }))).toBe('community');
    expect(effectiveOrigin('community', ev({ affected: 3 }))).toBe('confirmed-community');
    expect(effectiveOrigin('direct', ev())).toBe('direct');
  });
});

describe('stop', () => {
  it('stops when five interviews show no interest', () => {
    expect(shouldStop(ev({ interviews: 5 }), emptySolution()).stop).toBe(true);
    expect(shouldStop(ev({ interviews: 5, wouldPay: 2 }), emptySolution()).stop).toBe(false);
  });
  it('stops for unsafe or already-solved problems and for 10 asked with 0 yes', () => {
    expect(shouldStop(ev(), emptySolution(), { unsafe: true }).stop).toBe(true);
    expect(shouldStop(ev(), emptySolution(), { adequateExists: true }).stop).toBe(true);
    expect(shouldStop(ev(), { ...emptySolution(), asked: 10, yes: 0 }).stop).toBe(true);
  });
});

describe('ladder', () => {
  it('marks real progress in order and names the next rung', () => {
    const l = ladder(ev({ affected: 6, interviews: 2 }), { ...emptySolution(), asked: 5, yes: 3 });
    expect(l.filter((r) => r.done).map((r) => r.key)).toEqual(['reported', 'confirmed', 'interviewed', 'tested']);
    expect(nextRung(ev({ affected: 6, interviews: 2 }), { ...emptySolution(), asked: 5, yes: 3 })?.key).toBe('order');
  });
});

describe('addAnswers', () => {
  const a = { happens: true, frequency: 'weekly' as const, alternative: ' I discard it ', wouldTest: true, wouldPay: false };
  it('adds one person and fills gaps only', () => {
    const r = addAnswers(ev({ affected: 4 }), a);
    expect(r.affected).toBe(5);
    expect(r.wouldTest).toBe(1);
    expect(r.wouldPay).toBe(0);
    expect(r.frequency).toBe('weekly');
    expect(r.alternative).toBe('I discard it');
    expect(addAnswers(ev({ frequency: 'daily', alternative: 'x' }), a).frequency).toBe('daily');
  });
  it('ignores people the problem does not happen to', () => {
    const e = ev({ affected: 4 });
    expect(addAnswers(e, { ...a, happens: false })).toBe(e);
  });
});
