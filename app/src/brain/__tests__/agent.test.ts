import { describe, expect, it } from 'vitest';
import { agentRules, runAgent, type AgentModel, type ModelStep } from '../agent/agent';
import { toParams } from '../agent/claude';
import { safeRoute } from '../agent/platform';
import { readSnapshot } from '../agent/snapshot';
import { runTool, TOOLS } from '../agent/tools';
import type { Snapshot } from '../agent/types';
import { AI_NOTE } from '../safe';

const post = (id: string, title: string, extra: Record<string, unknown> = {}) =>
  ({ id, title, body: '', category: 'water', area: 'Gikondo', sample: true, metoo: 3, mine: { metoo: false, saved: false, solving: false }, ...extra });

const SNAP: Snapshot = readSnapshot({
  screen: '/',
  posts: [
    post('seed-water', 'No clean water near our street in Gikondo', { body: 'Women walk far every morning.' }),
    post('seed-print', 'Students cannot find affordable printing near campus', { category: 'education', area: 'Huye' }),
  ],
  projects: [{ id: 'seed-print', title: 'Students cannot find affordable printing', pct: 40, next: 'Send the test message.' }],
  signedIn: false,
});

const say = (text: string) => [{ role: 'user' as const, text }];

/** A scripted model: returns the given steps in order. */
function scripted(steps: ModelStep[]): AgentModel & { seen: number } {
  const m = { seen: 0, async step() { const s = steps[m.seen]; m.seen++; return s ?? { text: '', calls: [] }; } };
  return m;
}

describe('Oasis agent tools', () => {
  it('has a tool for each platform action, and none that pays or sends messages', () => {
    const names = TOOLS.map((t) => t.name);
    for (const n of ['find_posts', 'read_post', 'my_projects', 'explain_echo', 'plan_problem', 'open_screen', 'me_too', 'save_post', 'draft_post', 'start_solve', 'ask_helper']) expect(names).toContain(n);
    expect(names.some((n) => /pay|send|message|whatsapp|sms|email|transfer/.test(n))).toBe(false);
    for (const t of TOOLS) expect(t.input_schema.additionalProperties).toBe(false);
  });
  it('change tools only offer a button; they never change data', async () => {
    const o = await runTool('me_too', { post_id: 'seed-water' }, SNAP, null);
    expect(o.action).toMatchObject({ kind: 'metoo', postId: 'seed-water', route: '/post/seed-water' });
    expect(o.text).toMatch(/Nothing changes until the person taps/);
  });
  it('rejects unknown posts and unsafe routes', async () => {
    expect((await runTool('start_solve', { post_id: 'nope' }, SNAP, null)).error).toBe(true);
    expect((await runTool('open_screen', { route: 'https://evil.example', label: 'x' }, SNAP, null)).error).toBe(true);
    expect(safeRoute('/post/seed-water')).toBe('/post/seed-water');
    expect(safeRoute('/admin')).toBeNull();
    expect(safeRoute('javascript:alert(1)')).toBeNull();
  });
  it('strips phone numbers from the snapshot and from drafts', async () => {
    const s = readSnapshot({ posts: [post('x', 'Call 0781234567 for water')] });
    expect(s.posts[0].title).not.toMatch(/078/);
    const d = await runTool('draft_post', { text: 'Water is far, call 0781234567', area: 'Huye', topic: 'water' }, SNAP, null);
    expect(d.action?.draft?.text).not.toMatch(/078/);
  });
});

describe('Oasis agent without a key (rules)', () => {
  it('finds posts and offers to open them, with sources and the AI note', async () => {
    const r = await agentRules('find posts about water', SNAP);
    expect(r.text).toMatch(/clean water/);
    expect(r.actions[0]).toMatchObject({ kind: 'open', route: '/post/seed-water', label: 'No clean water' });
    expect(r.sources[0].route).toBe('/post/seed-water');
    expect(r.note).toBe(AI_NOTE);
  });
  it('drafts a post and opens it in Post', async () => {
    const r = await agentRules('Help me post about mothers in Huye who wait hours at the clinic', SNAP);
    expect(r.actions[0]).toMatchObject({ kind: 'draft_post', route: '/new?step=share' });
    expect(r.actions[0].draft?.text).toMatch(/^Mothers in Huye/);
  });
  it('plans and starts Solve for the post on screen', async () => {
    const r = await agentRules('make a plan for this', { ...SNAP, screen: '/post/seed-water' });
    expect(r.did).toContain('Built a plan');
    expect(r.actions[0]).toMatchObject({ kind: 'start_solve', route: '/solve/seed-water' });
    expect(r.text).toMatch(/Cheapest first fix/);
  });
  it('shows my projects', async () => {
    const r = await agentRules('what is my next step?', SNAP);
    expect(r.text).toMatch(/Send the test message/);
    expect(r.actions[0].route).toBe('/solve/seed-print');
  });
  it('never pays or sends: explains practice mode instead', async () => {
    const r = await agentRules('send money to the helper by mobile money', { ...SNAP, screen: '/post/seed-water' });
    expect(r.text).toMatch(/practice mode/);
    expect(r.actions.every((a) => a.kind === 'ask_helper')).toBe(true);
  });
  it('blocks phone numbers and points emergencies to 112', async () => {
    expect((await runAgent(say('my number is 0781234567'), SNAP, null)).ok).toBe(false);
    const e = await runAgent(say('someone is bleeding'), SNAP, null);
    expect(e.ok && e.reply.text).toMatch(/112/);
  });
});

describe('Oasis agent with a model', () => {
  it('runs read tools, turns change tools into buttons, then answers', async () => {
    const m = scripted([
      { text: '', calls: [{ id: 't1', name: 'find_posts', input: { query: 'water', topic: '', area: '' } }] },
      { text: '', calls: [{ id: 't2', name: 'start_solve', input: { post_id: 'seed-water' } }] },
      { text: 'Tap Start Solve to begin.', calls: [] },
    ]);
    const r = await runAgent(say('help me fix water'), SNAP, m);
    expect(m.seen).toBe(3);
    expect(r.ok && r.reply.text).toBe('Tap Start Solve to begin.');
    expect(r.ok && r.reply.actions[0]).toMatchObject({ kind: 'start_solve', route: '/solve/seed-water' });
    expect(r.ok && r.reply.did).toContain('Found 1 post');
  });
  it('stops after a few steps and falls back to the rules when the model fails', async () => {
    const loop = scripted(Array.from({ length: 20 }, (_, i) => ({ text: '', calls: [{ id: 'x' + i, name: 'my_projects', input: {} }] })));
    const r = await runAgent(say('find water posts'), SNAP, loop);
    expect(loop.seen).toBe(6);
    expect(r.ok && r.reply.fallback).toBe(true);
    const down: AgentModel = { async step() { throw new Error('down'); } };
    const f = await runAgent(say('find water posts'), SNAP, down);
    expect(f.ok && f.reply.actions[0].route).toBe('/post/seed-water');
  });
  it('sends tool results back in one user message', () => {
    const p = toParams([{ role: 'user', text: 'hi' }, { role: 'assistant', text: '', raw: [{ type: 'tool_use', id: 'a', name: 'my_projects', input: {} }] }, { role: 'tool', results: [{ id: 'a', text: '[]' }] }]);
    expect(p[2]).toMatchObject({ role: 'user', content: [{ type: 'tool_result', tool_use_id: 'a', content: '[]', is_error: false }] });
  });
});

describe('Oasis automates the Solve path', () => {
  it('turns "3 said yes, 1 no" into one Add to project button', async () => {
    const r = await agentRules('3 said yes and 1 said no', SNAP);
    expect(r.actions[0]).toMatchObject({ kind: 'record', postId: 'seed-print', result: { yes: 3, maybe: 0, no: 1, sold: 0, price: 0 } });
    expect(r.did[0]).toBe('Counted: 3 yes, 1 no');
  });
  it('reads sales and price', async () => {
    const r = await agentRules('I sold 4 at 500', SNAP);
    expect(r.actions[0].result).toMatchObject({ sold: 4, price: 500 });
  });
  it('records nothing without numbers', async () => {
    expect((await runTool('record_result', { post_id: 'seed-print', yes: 0, maybe: 0, no: 0, sold: 0, price: 0 }, SNAP, null)).error).toBe(true);
  });
});

describe('reading what happened from plain words', () => {
  it('counts yes, maybe, no, sales and price', async () => {
    const { parseResult } = await import('../agent/parse');
    expect(parseResult('3 said yes, two maybe and 1 no')).toEqual({ yes: 3, maybe: 2, no: 1, sold: 0, price: 0 });
    expect(parseResult('Sold 4 at 500')).toMatchObject({ sold: 4, price: 500 });
    expect(parseResult('2 orders today')).toMatchObject({ sold: 2 });
    expect(parseResult('how do I sell?')).toBeNull();
  });
});

describe('Oasis opened from a post', () => {
  it('reads and plans the post, then offers Start Solve and Me too', async () => {
    const r = await agentRules('What can I do about this?', { ...SNAP, screen: '/post/seed-water' });
    expect(r.did).toEqual(expect.arrayContaining(['Built a plan']));
    expect(r.actions.map((a) => a.kind)).toEqual(['start_solve', 'metoo']);
    expect(r.text).toMatch(/3 people have this in Gikondo \(sample\)/);
  });
});
