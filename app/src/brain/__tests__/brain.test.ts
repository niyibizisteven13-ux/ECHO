import { describe, expect, it } from 'vitest';
import { oasis, triage, coachRules, buildCoach, STAGE, type CoachContext, type JsonModel } from '..';
import { coachNorm } from '../coach';
import { claudeModel, parseJson } from '../claude';
import { AI_NOTE, hasPhone, plain, safeUrl, stripPhones } from '../safe';
import type { MissionKind } from '../types';

const moto = { title: 'Moto riders lose money because fuel prices change daily', body: 'Riders fill up without knowing the price.' };
const water = { title: 'No clean water near our street in Gikondo', body: 'Women walk far every morning.' };
const jobs = { title: 'Young workers cannot find a job near home', body: 'Hard to meet employers.' };

const ctx = (over: Partial<CoachContext> = {}): CoachContext => ({
  step: 'talk', mode: 'business', metoo: 3, talks: { yes: 2, maybe: 1, no: 0 }, yes10: 0, tried: 0,
  sales: 0, sold: 0, spent: 0, price: 1000, score: 40, ...over,
});

const mock = (reply: unknown): JsonModel & { calls: string[] } => {
  const calls: string[] = [];
  return { calls, async json(input: string) { calls.push(input); if (reply instanceof Error) throw reply; return reply; } };
};

describe('safe', () => {
  it('finds and strips phone numbers', () => {
    expect(hasPhone('call me on +250 788 123 456')).toBe(true);
    expect(hasPhone('I sell 20 kg for 1000')).toBe(false);
    expect(stripPhones('call 0788123456 now')).toBe('call now');
  });
  it('keeps only plain text', () => {
    expect(plain('<b>hi</b> there', 50)).toBe('hi there');
    expect(plain('x'.repeat(99), 10)).toHaveLength(10);
  });
  it('allows only https links', () => {
    expect(safeUrl('https://gov.rw/x')).toBe('https://gov.rw/x');
    expect(safeUrl('http://gov.rw')).toBeNull();
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('nope')).toBeNull();
  });
});

describe('triage', () => {
  it('picks the three paths', () => {
    expect(triage(moto).path).toBe('sell');
    expect(triage(water).path).toBe('fix');
    expect(triage(jobs).path).toBe('connect');
    expect(triage(moto).ok).toBe(true);
  });
  it('blocks phone numbers', () => {
    const t = triage({ title: 'Need water, call 0788 123 456' });
    expect(t.ok).toBe(false);
    expect(t.block).toBe('phone');
    expect(t.problem.title).not.toMatch(/0788/);
  });
  it('blocks too-short problems', () => {
    expect(triage({ title: 'water' }).block).toBe('too_short');
  });
  it('points emergencies to 112 instead of a plan', () => {
    const t = triage({ title: 'My neighbour is being abused at home' });
    expect(t.block).toBe('emergency');
    expect(t.message).toContain('112');
  });
});

describe('coach', () => {
  it('has rule advice for every mission', () => {
    for (const k of Object.keys(STAGE) as MissionKind[]) {
      const c = coachRules(moto, ctx({ step: k }));
      expect(c.actions.length, k).toBe(3);
      expect(c.summary.length, k).toBeGreaterThan(10);
      expect(c.note).toBe(AI_NOTE);
      expect(c.fallback).toBe(true);
    }
  });
  it('uses the numbers', () => {
    expect(coachRules(moto, ctx()).summary).toContain('2 yes');
    expect(coachRules(moto, ctx({ step: 'earn', sold: 1000, spent: 3000 })).risk).toMatch(/more than you earn/);
  });
  it('cleans model output and fills gaps from the rules', () => {
    const base = coachRules(moto, ctx());
    const c = coachNorm({ summary: '<i>Good</i> start. Call 0788123456.', actions: ['a', 'b', 'c', 'd'], risk: '' }, base);
    expect(c.summary).not.toMatch(/0788|<i>/);
    expect(c.actions).toEqual(['a', 'b', 'c']);
    expect(c.risk).toBe(base.risk);
    expect(c.fallback).toBeUndefined();
  });
  it('sends only public facts and numbers to the model', async () => {
    const m = mock({ summary: 'ok then', actions: ['x'], risk: 'r', ask: 'q' });
    const c = await buildCoach(moto, ctx(), m);
    expect(c.actions).toEqual(['x']);
    expect(m.calls[0]).toContain('"stage":"Problem"');
    expect(m.calls[0]).toContain('"country":"Rwanda"');
  });
  it('falls back when the model fails', async () => {
    expect((await buildCoach(moto, ctx(), mock(new Error('down')))).fallback).toBe(true);
    expect((await buildCoach(moto, ctx(), null)).fallback).toBe(true);
  });
});

describe('oasis facade', () => {
  it('never sends a blocked problem to the model', async () => {
    const m = mock({});
    const r = await oasis(m).plan({ title: 'Call me 0788123456 about water' });
    expect(r.kit).toBeNull();
    expect(m.calls).toHaveLength(0);
  });
  it('builds a plan in mock mode', async () => {
    const r = await oasis(null).plan(moto);
    expect(r.kit?.fallback).toBe(true);
    expect(r.triage.path).toBe('sell');
  });
  it('coaches through the facade', async () => {
    expect((await oasis(null).coach(water, ctx({ step: 'share', mode: 'community' }))).actions).toHaveLength(3);
  });
});

describe('claude model', () => {
  it('is off without a key or in mock mode', () => {
    expect(claudeModel({})).toBeNull();
    expect(claudeModel({ ANTHROPIC_API_KEY: 'k', OASIS_MOCK: '1' })).toBeNull();
    expect(claudeModel({ ANTHROPIC_API_KEY: 'k' })).not.toBeNull();
  });
  it('pulls JSON out of a reply', () => {
    expect(parseJson('Here: {"a":1} done')).toEqual({ a: 1 });
    expect(() => parseJson('none')).toThrow();
  });
});
