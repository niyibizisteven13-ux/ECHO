import { beforeEach, describe, expect, it } from 'vitest';
import { SEEDS } from '@/lib/problems';
import { allWork, boardFor, boardTeams, mine, stats, updateAssignment, verificationSteps } from '../work';
import { SAMPLE_CONTRIBUTORS } from '../data';

const store: Record<string, string> = {};
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  const ls = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } };
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
  Object.defineProperty(globalThis, 'window', { value: { dispatchEvent() {} }, configurable: true });
  Object.defineProperty(globalThis, 'Event', { value: class {}, configurable: true });
});

describe('contributor work', () => {
  it('shows example teams for sample problems so the board is not empty', () => {
    const items = allWork(SEEDS);
    expect(items.length).toBeGreaterThan(8);
    expect(items.every((w) => w.a.status === 'open')).toBe(true);
    expect(items.every((w) => w.a.unpaid)).toBe(true);
  });
  it('filters the board to the roles the contributor has', () => {
    const c = SAMPLE_CONTRIBUTORS.find((x) => x.id === 'c-7')!; // designer only
    const b = boardFor(allWork(SEEDS), c);
    expect(b.length).toBeGreaterThan(0);
    expect(b.every((w) => w.a.role === 'designer')).toBe(true);
  });
  it('accepting an example assignment saves a team and keeps it across reads', () => {
    const p = SEEDS[0];
    const first = allWork(SEEDS).find((w) => w.postId === p.id)!;
    updateAssignment(p, first.a.id, { status: 'accepted', contributorId: 'me' });
    const again = allWork(SEEDS).find((w) => w.a.id === first.a.id)!;
    expect(again.a.status).toBe('accepted');
    expect(mine(again)).toBe(true);
    expect(boardTeams(SEEDS).find((t) => t.p.id === p.id)!.team.assignments.length).toBeGreaterThan(3);
  });
  it('counts finished work and hours', () => {
    const p = SEEDS[0];
    const w = allWork(SEEDS).find((x) => x.postId === p.id)!;
    updateAssignment(p, w.a.id, { status: 'done', contributorId: 'me' });
    const s = stats(allWork(SEEDS));
    expect(s.done).toBe(1);
    expect(s.hours).toBe(w.a.hours);
  });
  it('verification needs a person: the contributor cannot reach the tick alone', () => {
    const c = { ...SAMPLE_CONTRIBUTORS[2], verified: false };
    const steps = verificationSteps(c, 'requested');
    expect(steps.map((s) => s.done)).toEqual([true, true, false, false]);
    expect(verificationSteps(null, 'none').every((s) => !s.done)).toBe(true);
  });
});
