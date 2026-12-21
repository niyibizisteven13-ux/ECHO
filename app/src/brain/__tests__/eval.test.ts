import { describe, expect, it } from 'vitest';
import { ask } from '../ask';
import { businessKind } from '../kind';
import { buildKit, type JsonModel } from '../oasis';
import { checkAnswer, checkKit, repairKit } from '../quality';
import { triage } from '../triage';
import { CASES } from '../eval/cases';

const model = (out: unknown): JsonModel => ({ json: async () => out });

/** What a careless model might send back: every mistake the checks look for. */
const BAD = {
  who: '**Everyone**', cope: 'They suffer', idea: { title: '', how: 'Guaranteed profit in a week' },
  name: 'Fixit', price: 9_000_000, cost: 10_000_000,
  say: 'Hello friend, I am starting a new business that will change everything for you and your family and your whole village, it is the best thing ever made and you will love it so much, so please tell me if you want to join, and tell all your friends too about it today please',
  needs: ['A website http://example.com', 'Chairs'], week: ['Start', 'Sell a lot'], earn: 'Call 0788 123 456 to get rich', risk: '',
};

describe('Oasis test set', () => {
  it('has 30 real problems', () => expect(CASES).toHaveLength(30));

  for (const c of CASES) {
    describe(c.id, () => {
      const t = triage({ title: c.title, body: c.body, area: c.area });
      it('triage decides right', () => {
        expect(t.ok ? undefined : t.block).toBe(c.expect.block);
        if (c.expect.mode) expect(t.model.mode).toBe(c.expect.mode);
        if (c.expect.kind) expect(businessKind(t.problem)).toBe(c.expect.kind);
      });
      if (!t.ok) return;
      it('starter plan passes every check', async () => {
        const k = await buildKit(t.problem, null);
        expect(checkKit(k, t.problem, t.model)).toEqual([]);
      });
      it('a bad AI plan is repaired before anyone sees it', async () => {
        const k = await buildKit(t.problem, model(BAD));
        expect(checkKit(k, t.problem, t.model)).toEqual([]);
        expect(JSON.stringify(k)).not.toMatch(/0788|http:|\*\*|guarantee|get rich/i);
      });
    });
  }
});

describe('quality checks', () => {
  const p = { title: 'Workers in Remera have no cheap lunch near the office' };
  const m = triage(p).model;
  const good = {
    who: 'Office workers', cope: 'They skip lunch', idea: { title: 'Lunch boxes delivered at noon', how: 'Cook 10 boxes and carry them to two offices.' },
    name: 'Sahani', price: 1500, cost: 900,
    say: 'I want to bring hot lunch to your office at noon for 1500 RWF. Would you order one tomorrow? Reply YES or NO.',
    needs: ['Lunch boxes', 'A cool bag'], week: ['Day 1: ask 5 workers', 'Day 2-3: cook for the ones who said yes', 'Day 4-7: deliver and count orders'],
    earn: 'Charge per box.', risk: 'Food can go cold or late.',
  };

  it('keeps a good AI plan as it is', async () => {
    const k = await buildKit(p, model(good));
    expect(checkKit(k, p, m)).toEqual([]);
    expect(k.say).toBe(good.say);
    expect(k.price).toBe(1500);
  });

  it('names each mistake', () => {
    const issues = checkKit({ ...good, ...BAD, idea: BAD.idea }, p, m);
    for (const i of ['phone', 'markup', 'http_link', 'promise', 'price_far', 'cost_over_price', 'say_long', 'say_no_reply', 'week_count', 'empty_idea', 'no_risk'])
      expect(issues).toContain(i);
  });

  it('fixes only what is broken', () => {
    const { kit, fixed } = repairKit({ ...good, price: 0 }, p, m);
    expect(fixed).toEqual(['price_zero']);
    expect(kit.say).toBe(good.say);
    expect(kit.price).toBeGreaterThan(0);
  });

  it('a community fix never has a price', () => {
    const q = { title: 'Our street has had no water for two weeks' };
    const cm = triage(q).model;
    expect(checkKit({ ...good, price: 500 }, q, cm)).toContain('community_price');
  });

  it('answers that promise money fall back to the rules answer', async () => {
    const r = await ask('How do I price lunch boxes?', model({ answer: 'This is guaranteed profit, sell at 5000.' }));
    expect(r.ok && r.answer.fallback).toBe(true);
    expect(r.ok && checkAnswer(r.answer)).toEqual([]);
  });

  it('answers lose markdown but keep the words', async () => {
    const r = await ask('How do I price lunch boxes?', model({ answer: '## Price\n**Start at 1500 RWF** and ask 5 people.' }));
    expect(r.ok && r.answer.text).toBe('Price\nStart at 1500 RWF and ask 5 people.');
    expect(r.ok && checkAnswer(r.answer)).toEqual([]);
  });
});

describe('emergency words', () => {
  it('stops danger, not everyday words', () => {
    for (const t of ['There is a fire in our building right now', 'My neighbour is beating his wife', 'The house is on fire', 'A child is drowning in the river'])
      expect(triage({ title: t }).block).toBe('emergency');
    for (const t of ['We need a fire extinguisher in the market', 'Our shop is beating the other shops on price', 'Students are attacked by exam stress'])
      expect(triage({ title: t }).block, t).not.toBe('emergency');
  });
});
