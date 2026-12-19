import { describe, expect, it } from 'vitest';
import { kitFallback, problemModel } from '@/brain/model';
import { STAGE } from '@/brain/coach';
import type { MissionKind } from '@/brain/types';
import { initState, kind } from '../engine';
import { answer, autoPlan, oneStep, quiet, titleWords } from '../one';

const p = { title: 'Moto riders lose money because fuel prices change daily' };
const start = () => autoPlan(initState(p), kitFallback(p, problemModel(p)));

describe('one thing per screen', () => {
  it('every step has a title of 4 words or fewer and at most one action', () => {
    for (const k of Object.keys(STAGE) as MissionKind[]) {
      const s = { ...start(), plan: [k], pi: 0 };
      const st = oneStep(s, p);
      expect(titleWords(st.title), `${k}: "${st.title}"`).toBeLessThanOrEqual(4);
      expect(st.answers.length, k).toBeLessThanOrEqual(3);
    }
  });
  it('Oasis plans and accepts by itself, then the first ask is to send', () => {
    const s = start();
    expect(kind(s)).toBe('test');
    const st = oneStep(s, p);
    expect(st.action?.kind).toBe('whatsapp');
    expect(st.action?.text).toMatch(/Reply YES or NO/);
    expect(st.oasis.map((d) => d.label)).toContain('Plan');
  });
  it('3 yes taps move on without any "I did it" screen', () => {
    let s = start();
    s = answer(s, 'yes'); s = answer(s, 'yes');
    expect(kind(s)).toBe('test');
    s = answer(s, 'yes');
    expect(kind(s)).toBe('build');
  });
  it('3 no taps lead to a pause, and "Keep going" goes on', () => {
    let s = start();
    for (let i = 0; i < 3; i++) s = answer(s, 'no');
    expect(kind(s)).toBe('pivot');
    s = answer(s, 'keep');
    expect(kind(s)).toBe('build');
  });
  it('no replies adds one more group to post in', () => {
    expect(kind(quiet(start()))).toBe('share2');
  });
  it('the build step hands the person a ready Claude prompt', () => {
    let s = start();
    for (let i = 0; i < 3; i++) s = answer(s, 'yes');
    const st = oneStep(s, p);
    expect(st.action?.kind).toBe('claude');
    expect(st.action?.text).toContain(p.title);
  });
  it('a sale is counted and the path finishes', () => {
    let s = start();
    for (let i = 0; i < 3; i++) s = answer(s, 'yes');
    s = answer(s, 'ok');
    expect(kind(s)).toBe('sell');
    s = answer(s, 'sale');
    expect(s.sales).toHaveLength(1);
    expect(kind(s)).toBe('grow');
    s = answer(s, 'ok');
    expect(s.done).toBe(true);
    expect(oneStep(s, p).title).toBe('All done');
  });
});
