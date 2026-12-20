import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { earned, nextStep, proItems, progress, PRO_BAR, PROVEN_METOO, REPORT_LIMIT, type ProStats } from '@/pro/standard';

const done: ProStats = { posts: 10, proven: 3, answers: 20, solved: 3, days: 30, reports: 0 };

describe('the Pro standard', () => {
  it('is earned only when every line is met and reports are few', () => {
    expect(earned(done)).toBe(true);
    for (const k of Object.keys(PRO_BAR) as Array<keyof typeof PRO_BAR>) expect(earned({ ...done, [k]: PRO_BAR[k] - 1 })).toBe(false);
    expect(earned({ ...done, reports: REPORT_LIMIT })).toBe(false);
  });
  it('one huge number cannot carry the rest', () => {
    expect(progress({ ...done, posts: 500, proven: 0, answers: 0, solved: 0, days: 0 })).toBeCloseTo(0.2);
    expect(progress(done)).toBe(1);
  });
  it('says the one next thing, the furthest behind first', () => {
    expect(nextStep({ ...done, answers: 2 })).toBe('Answer 18 more questions.');
    expect(nextStep({ ...done, solved: 2 })).toBe('Take 1 more problem to a sale or a fix.');
    expect(nextStep(done)).toBeNull();
    expect(nextStep({ ...done, reports: 5 })).toMatch(/Reports/);
    expect(proItems({ ...done, posts: -3 })[0].have).toBe(0);
  });
  it('uses the same numbers as the server (0007_pro.sql)', () => {
    const sql = readFileSync(join(__dirname, '../../../../supabase/migrations/0007_pro.sql'), 'utf8');
    for (const [k, v] of Object.entries(PRO_BAR)) expect(sql).toContain(`(c->>'${k}')::int >= ${v}`);
    expect(sql).toContain(`>= ${PROVEN_METOO}),`);
    expect(sql).toContain(`(c->>'reports')::int < ${REPORT_LIMIT}`);
  });
});
