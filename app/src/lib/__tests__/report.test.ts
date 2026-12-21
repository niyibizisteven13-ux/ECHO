import { describe, expect, it } from 'vitest';
import { makeReport } from '../makeReport';
import { guessCategory } from '../report';
import { cardVar, fitSize } from '@/lib/media';

describe('report in one step', () => {
  it('Oasis picks the topic', () => {
    expect(guessCategory('No clean water near our street')).toBe('water');
    expect(guessCategory('Moto riders overpay for fuel')).toBe('transport');
    expect(guessCategory('Students cannot print before exams')).toBe('education');
    expect(guessCategory('Something odd happens')).toBe('other');
  });
  it('turns one sentence into a post, counted as me', () => {
    const r = makeReport({ text: 'Tomatoes spoil before sunset at our market. We throw away a crate each week.', area: 'Huye' }, 1_700_000_000_000);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.post.title).toBe('Tomatoes spoil before sunset at our market.');
    expect(r.post.quote).toBe('We throw away a crate each week.');
    expect(r.post.category).toBe('food');
    expect(r.post.anon).toBe(true);
    expect(r.post.evidence?.affected).toBe(1);
  });
  it('a witness report starts unconfirmed', () => {
    const r = makeReport({ text: 'Women walk far for water every morning', saw: true });
    expect(r.ok && r.post.origin).toBe('community');
    expect(r.ok && r.post.evidence?.affected).toBe(0);
  });
  it('blocks phone numbers, emergencies and one-word posts', () => {
    expect(makeReport({ text: 'Call me on 0788 123 456 about water' }).ok).toBe(false);
    expect(makeReport({ text: 'My neighbour is being abused at home' })).toMatchObject({ ok: false, message: expect.stringContaining('112') });
    expect(makeReport({ text: 'water' })).toMatchObject({ ok: false, message: 'Say a bit more.' });
  });
});

describe('photos and text cards', () => {
  it('shrinks the longest side to 900px and never enlarges', () => {
    expect(fitSize(4000, 3000)).toEqual({ w: 900, h: 675 });
    expect(fitSize(600, 800)).toEqual({ w: 600, h: 800 });
  });
  it('text card colours come from the tokens', () => {
    expect(cardVar(0)).toBe('var(--card-1)');
    expect(cardVar(5)).toBe('var(--card-2)');
  });
});
