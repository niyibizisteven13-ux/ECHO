import { describe, expect, it } from 'vitest';
import { ask, askRules, stepFor } from '../ask';
import { AI_NOTE } from '../safe';

describe('ask Oasis', () => {
  it('picks the step from the words', () => {
    expect(stepFor('How much should I charge?')).toBe('price');
    expect(stepFor('Where do I find my first customer?')).toBe('sell');
    expect(stepFor('Hello')).toBe('auto');
  });
  it('answers without a key, with the AI note', async () => {
    const r = await ask('How much should I charge for printing?', null);
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.answer.text.length).toBeGreaterThan(20); expect(r.answer.note).toBe(AI_NOTE); expect(r.answer.fallback).toBe(true); }
  });
  it('never sends phone numbers or emails to the model', async () => {
    let called = false;
    const model = { json: async () => { called = true; return { answer: 'x' }; } };
    expect((await ask('Call me on 078 123 4567', model)).ok).toBe(false);
    expect((await ask('Write to me at a@b.rw', model)).ok).toBe(false);
    expect(called).toBe(false);
  });
  it('keeps model answers plain and strips phones; falls back on errors', async () => {
    const r = await ask('How do I sell?', { json: async () => ({ answer: '<b>Sell</b> at the market, call 0781234567' }) });
    expect(r.ok && r.answer.text).toBe('Sell at the market, call');
    const f = await ask('How do I sell?', { json: async () => { throw new Error('down'); } });
    expect(f.ok && f.answer.fallback).toBe(true);
    expect(askRules('grow').text).toContain('1.');
  });
});
