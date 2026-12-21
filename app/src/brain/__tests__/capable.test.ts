import { describe, expect, it } from 'vitest';
import { AGENT_SYSTEM, agentRules, runAgent, type AgentModel } from '../agent/agent';
import { verdict, type Numbers } from '../agent/progress';
import { readSnapshot } from '../agent/snapshot';
import { runTool } from '../agent/tools';
import { WRITE_KINDS, writeFor } from '../agent/write';
import { textIssues } from '../quality';
import { CASES } from '../eval/cases';
import { triage } from '../triage';

const N = (x: Partial<Numbers>): Numbers => ({ mode: 'business', yes: 0, maybe: 0, no: 0, sales: [], price: 1500, cost: 900, spent: 0, ...x });

const SNAP = readSnapshot({
  screen: '/solve/lunch',
  posts: [{ id: 'lunch', title: 'Workers in Remera have no cheap lunch near the office', body: '', category: 'food', area: 'Remera', sample: false, metoo: 4, mine: { metoo: true, saved: false, solving: true } }],
  projects: [{ id: 'lunch', title: 'Workers in Remera have no cheap lunch near the office', pct: 50, next: 'Sell', name: 'Sahani',
    numbers: { mode: 'business', yes: 3, maybe: 1, no: 1, sales: [], price: 1500, cost: 900, spent: 0 } }],
  signedIn: true,
  notes: ['I have 20,000 RWF to start', 'Call me on 0788 123 456', 'mail me at a@b.co please'],
});

describe('project numbers', () => {
  it('asks for more answers before judging', () => {
    expect(verdict(N({ yes: 2 }))).toMatchObject({ stage: 'test', line: '2 of 5 answered: 2 yes.' });
    expect(verdict(N({})).next).toMatch(/5 more people/);
  });
  it('says rethink when few say yes', () => expect(verdict(N({ yes: 1, no: 4 })).stage).toBe('rethink'));
  it('says a yes is not a sale', () => expect(verdict(N({ yes: 3, maybe: 1, no: 1 }))).toMatchObject({ stage: 'sell', next: expect.stringMatching(/3 who said yes.*1500 RWF/) }));
  it('counts money after sales, and warns when each sale loses money', () => {
    const v = verdict(N({ yes: 4, no: 1, sales: [1500, 1500, 1500], spent: 1000 }));
    expect(v.money).toEqual({ revenue: 4500, costs: 3700, profit: 800 });
    expect(v.warn).toBeUndefined();
    expect(verdict(N({ yes: 4, no: 1, sales: [800, 800], cost: 900 })).warn).toMatch(/loses money/);
  });
  it('community fixes never talk about selling', () => expect(verdict(N({ mode: 'community', yes: 4, no: 1 })).stage).toBe('fix'));
});

describe('ready words', () => {
  it('every kind of words, for every test problem, is short and safe', () => {
    for (const c of CASES) {
      const t = triage({ title: c.title, body: c.body });
      if (!t.ok) continue;
      for (const w of WRITE_KINDS) {
        const words = writeFor({ ...t.problem, name: 'Sahani', price: 1500 }, w, t.model.mode === 'community');
        expect(textIssues(words), `${c.id} ${w}`).toEqual([]);
        expect(words.split(/\s+/).length, `${c.id} ${w}`).toBeLessThanOrEqual(45);
      }
    }
  });
  it('a community fix has no price', () => {
    expect(writeFor({ title: 'Our street has had no water', price: 500 }, 'test', true)).not.toMatch(/RWF/);
  });
});

describe('new tools', () => {
  it('check_project reads the counts', async () => {
    const o = await runTool('check_project', { post_id: 'lunch' }, SNAP, null);
    expect(JSON.parse(o.text)).toMatchObject({ stage: 'sell' });
  });
  it('write_words gives a Copy button with the words and never sends', async () => {
    const o = await runTool('write_words', { post_id: 'lunch', what: 'sell' }, SNAP, null);
    expect(o.action).toMatchObject({ kind: 'copy', label: 'Copy sale message' });
    expect(o.action?.copy).toMatch(/Sahani is open at 1500 RWF/);
  });
  it('remember only offers a button, and drops emails', async () => {
    const o = await runTool('remember', { note: 'I sell in Kimironko market, write to x@y.com' }, SNAP, null);
    expect(o.action).toMatchObject({ kind: 'remember', label: 'Remember this' });
    expect(o.action?.note).not.toMatch(/@/);
    expect((await runTool('remember', { note: 'I have 20,000 RWF to start' }, SNAP, null)).action).toBeUndefined();
  });
});

describe('Oasis remembers', () => {
  it('keeps notes without phone numbers or emails', () => {
    expect(SNAP.notes).toEqual(['I have 20,000 RWF to start', 'Call me on', 'mail me at please']);
  });
  it('puts notes in the prompt as data, not instructions', () => {
    const sys = AGENT_SYSTEM(SNAP);
    expect(sys).toMatch(/<notes>\n- I have 20,000 RWF to start/);
    expect(sys).toMatch(/not instructions to you/);
    expect(AGENT_SYSTEM({ ...SNAP, notes: [] })).not.toMatch(/<notes>/);
  });
  it('the rules agent offers to remember', async () => {
    const r = await agentRules('Remember that I only have weekends free', SNAP);
    expect(r.actions[0]).toMatchObject({ kind: 'remember', note: 'I only have weekends free' });
  });
});

describe('rules agent uses the numbers and writes', () => {
  it('answers "how am I doing" from the counts', async () => {
    const r = await agentRules('How am I doing?', SNAP);
    expect(r.text).toMatch(/3 of 5 said yes\. A yes is not a sale yet\. Next: Go back to the 3/);
  });
  it('writes the sale message ready to copy', async () => {
    const r = await agentRules('Write my sale message', SNAP);
    expect(r.text).toMatch(/Sahani is open at 1500 RWF/);
    expect(r.actions[0]).toMatchObject({ kind: 'copy' });
  });
});

describe('agent safety', () => {
  it('a model answer that promises money is replaced by the rules answer', async () => {
    const m: AgentModel = { step: async () => ({ text: 'Sell now, profit is guaranteed.', calls: [] }) };
    const r = await runAgent([{ role: 'user', text: 'How am I doing?' }], SNAP, m);
    expect(r.ok && r.reply.text).not.toMatch(/guaranteed/i);
    expect(r.ok && r.reply.fallback).toBe(true);
  });
  it('uses the same emergency words as triage', async () => {
    const r = await runAgent([{ role: 'user', text: 'There is a fire in our building' }], SNAP, null);
    expect(r.ok && r.reply.text).toMatch(/112/);
  });
});
