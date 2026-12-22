import { afterEach, describe, expect, it } from 'vitest';
import { agentRules } from '../agent/agent';
import { runTool, TOOLS } from '../agent/tools';
import type { Snapshot } from '../agent/types';
import { improveProject, publicQuery, researchPost, researchQuestion, resetResearch, spendResearch } from '../research';
import { planPost, type ResearchModel } from '../video';

const SRC = [{ title: 'Kigali lunch prices 2026', url: 'https://example.rw/lunch' }, { title: 'Bad', url: 'http://insecure.example' }];
const ANSWER = { found: ['Office lunch in Kigali costs 1,500 to 2,500 RWF (2026).'], rivals: ['Two canteens in Remera sell at 2,000 RWF.'], rules: ['Food sellers need a hygiene certificate from the district.'], ideas: ['Pre-orders by WhatsApp cut waste in Nairobi.'], better: 'Sell at 1,500 RWF with next-day pre-orders, under the canteens.' };

function fake(answer: unknown = ANSWER, sources = SRC) {
  const prompts: string[] = [];
  const m: ResearchModel = { async read(prompt) { prompts.push(prompt); return { json: answer, sources }; } };
  return { m, prompts };
}
const P = { title: 'Workers in Remera have no cheap lunch near the office', category: 'food', area: 'Remera' };

afterEach(() => resetResearch());

describe('Oasis researches every post', () => {
  it('keeps facts only with an https source, and drops http sources', async () => {
    const { m } = fake();
    const r = await researchPost(P, m);
    expect(r.rivals[0]).toContain('2,000');
    expect(r.sources).toEqual([{ title: 'Kigali lunch prices 2026', url: 'https://example.rw/lunch' }]);
    expect(r.fallback).toBeUndefined();
  });
  it('no source, no facts: only the advice stays', async () => {
    const { m } = fake(ANSWER, []);
    const r = await researchPost(P, m);
    expect(r.found).toEqual([]);
    expect(r.rivals).toEqual([]);
    expect(r.fallback).toBe(true);
  });
  it('sends only public words: title, topic and place, never the body', async () => {
    const { m, prompts } = fake();
    await researchPost({ ...P, body: 'My name is Jean, private details here' }, m);
    expect(prompts[0]).toContain('Remera');
    expect(prompts[0]).not.toContain('Jean');
  });
  it('without a key, the playbook answers', async () => {
    const r = await researchPost(P, null);
    expect(r.fallback).toBe(true);
    expect(r.better).toMatch(/orders/);
  });
  it('a post without a video is planned with its research', async () => {
    const { m } = fake();
    const prompts: string[] = [];
    const json = { async json(p: string) { prompts.push(p); return {}; } };
    const out = await planPost(P, undefined, { json, research: m });
    if ('block' in out) throw new Error('blocked');
    expect(out.research?.rivals.length).toBe(1);
    expect(prompts[0]).toContain('<research>');
    expect(prompts[0]).toContain('hygiene certificate');
  });
  it('the same post is researched once a day, and a daily cap stops the bill', async () => {
    const { m, prompts } = fake();
    await researchPost(P, m); await researchPost(P, m);
    expect(prompts.length).toBe(1);
    resetResearch();
    const env = { OASIS_RESEARCH_DAILY: '1' };
    expect(spendResearch(env)).toBe(true);
    expect(spendResearch(env)).toBe(false);
  });
});

describe('Oasis researches questions and makes projects better', () => {
  it('never searches phone numbers or emails', () => {
    expect(publicQuery('call +250 788 123 456 about lunch prices')).toBe('call about lunch prices');
    expect(publicQuery('me@x.rw')).toBeNull();
  });
  it('answers a question with sources', async () => {
    const r = await researchQuestion('who sells school lunch in Kigali', fake().m);
    expect(r?.sources.length).toBe(1);
  });
  it('improve reads the numbers first, then researches', async () => {
    const { m, prompts } = fake();
    const out = await improveProject({ title: P.title, area: 'Remera', numbers: { mode: 'business', yes: 1, maybe: 1, no: 3, sales: [], price: 1500, cost: 900, spent: 0 } }, m);
    expect(out.verdict?.stage).toBe('rethink');
    expect(prompts[0]).toContain('Only 1 of 5 said yes');
    expect(out.research.better).toContain('pre-orders');
  });
});

const snap: Snapshot = {
  screen: '/', signedIn: false, notes: [],
  posts: [{ id: 'p1', title: P.title, body: '', area: 'Remera', category: 'food', metoo: 4, sample: false, mine: { metoo: false, saved: false, solving: true } }],
  projects: [{ id: 'p1', title: P.title, pct: 20, next: 'Test', numbers: { mode: 'business', yes: 1, maybe: 1, no: 3, sales: [], price: 1500, cost: 900, spent: 0 } }],
} as unknown as Snapshot;

describe('Oasis agent research tools', () => {
  it('are read tools, and no tool can send or pay', () => {
    for (const n of ['research', 'improve_project']) expect(TOOLS.find((t) => t.name === n)?.change).toBe(false);
  });
  it('research shows web sources as https links', async () => {
    const o = await runTool('research', { question: 'lunch prices Kigali' }, snap, null, fake().m);
    expect(o.sources?.[0].route).toBe('https://example.rw/lunch');
  });
  it('without a key, "make it better" still gives the next step from the numbers', async () => {
    const r = await agentRules('how can I make my project better?', snap, null, null);
    expect(r.did).toContain('Looked for a better way');
    expect(r.text).toMatch(/Only 1 of 5 said yes/);
  });
  it('with research, "who sells lunch in Remera" answers from the web', async () => {
    const r = await agentRules('who sells lunch in Remera?', snap, null, fake().m);
    expect(r.text).toContain('2,000 RWF');
    expect(r.sources[0].route).toMatch(/^https:/);
  });
});
