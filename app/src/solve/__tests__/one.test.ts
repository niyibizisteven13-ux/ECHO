import { describe, expect, it } from 'vitest';
import { decodeBrief } from '@/brain/connector';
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
    expect(kind(s)).toBe('sell');
  });
  it('3 no taps lead to a pause, and "Keep going" goes on', () => {
    let s = start();
    for (let i = 0; i < 3; i++) s = answer(s, 'no');
    expect(kind(s)).toBe('pivot');
    s = answer(s, 'keep');
    expect(kind(s)).toBe('sell');
  });
  it('no replies adds one more group to post in', () => {
    expect(kind(quiet(start()))).toBe('share2');
  });
  it('Sell carries Build in Claude and ChatGPT, which build only through the Tornship connector', () => {
    let s = start();
    for (let i = 0; i < 3; i++) s = answer(s, 'yes');
    const st = oneStep(s, p);
    expect(st.action?.kind).toBe('whatsapp');
    const c = st.oasis.find((d) => d.label === 'Build in Claude');
    const g = st.oasis.find((d) => d.label === 'Build in ChatGPT');
    expect(c?.href).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
    expect(g?.href).toMatch(/^https:\/\/chatgpt\.com\/\?q=/);
    const ask = decodeURIComponent(c!.href!.split('q=')[1]);
    expect(ask).toMatch(/^Use the Tornship connector to build this: E1\./);
    const b = decodeBrief(ask);
    expect(b?.title).toBe(p.title);
  });
  it('a community fix keeps one Do it step with the prompt', () => {
    const w = { title: 'No clean water near our street in Gikondo' };
    let s = autoPlan(initState(w), kitFallback(w, problemModel(w)));
    for (let i = 0; i < 3; i++) s = answer(s, 'yes');
    expect(kind(s)).toBe('build');
    expect(oneStep(s, w).action?.kind).toBe('claude');
  });
  it('a sale is counted and the path finishes', () => {
    let s = start();
    for (let i = 0; i < 3; i++) s = answer(s, 'yes');
    expect(kind(s)).toBe('sell');
    s = answer(s, 'sale');
    expect(s.sales).toHaveLength(1);
    expect(kind(s)).toBe('grow');
    s = answer(s, 'ok');
    expect(s.done).toBe(true);
    expect(oneStep(s, p).title).toBe('All done');
  });
});

describe('telling Oasis what happened', () => {
  it('"3 yes 1 no" in Test moves straight to Sell; "sold 2 at 500" moves to Grow', async () => {
    const { applyResult } = await import('../one');
    let s = start();
    s = applyResult(s, { yes: 3, maybe: 0, no: 1, sold: 0, price: 0 });
    expect(kind(s)).toBe('sell');
    s = applyResult(s, { yes: 0, maybe: 0, no: 0, sold: 2, price: 500 });
    expect(s.sales).toEqual([500, 500]);
    expect(kind(s)).toBe('grow');
  });
});
