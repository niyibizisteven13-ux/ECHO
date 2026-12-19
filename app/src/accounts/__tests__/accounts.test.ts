import { describe, expect, it } from 'vitest';
import { emptyEvidence } from '@/evidence/types';
import type { StoredProblem } from '@/lib/problems';
import { follows, makeAccount } from '../account';
import { kitText, storyKit, toCsv } from '../story';
import { KINDS } from '../types';

const NOW = Date.UTC(2026, 11, 19);
const P: StoredProblem = { id: 'p1', at: NOW, title: 'No clean water, "near" our street', area: 'Gikondo', category: 'water', origin: 'direct', quote: 'We walk 40 minutes.',
  evidence: { ...emptyEvidence(), affected: 12, interviews: 4, wouldPay: 3, frequency: 'daily' } };

describe('accounts', () => {
  it('every kind has an emoji, a label and a short promise', () => {
    for (const k of KINDS) { expect(k.emoji).toBeTruthy(); expect(k.gets.split(' ').length).toBeLessThanOrEqual(5); }
  });
  it('a journalist needs a media outlet', () => {
    const r = makeAccount({ kind: 'journalist', name: 'Aline' });
    expect(r.ok).toBe(false);
    expect(makeAccount({ kind: 'journalist', name: 'Aline', org: 'Kigali Today' }).ok).toBe(true);
  });
  it('blocks phone numbers and never starts verified', () => {
    expect(makeAccount({ kind: 'person', name: 'Call 0788123456' })).toMatchObject({ ok: false, message: 'No phone numbers.' });
    const r = makeAccount({ kind: 'organization', name: 'Eric', org: 'Water NGO', topics: ['water', 'bogus'] });
    expect(r.ok && r.account.verified).toBe(false);
    expect(r.ok && r.account.topics).toEqual(['water']);
  });
  it('a person has no organization field', () => {
    const r = makeAccount({ kind: 'person', name: 'Jo', org: 'Should drop' });
    expect(r.ok && r.account.org).toBeUndefined();
  });
  it('follows by topic or area', () => {
    const r = makeAccount({ kind: 'leader', name: 'Jo', org: 'Gikondo sector', area: 'gikondo' });
    if (!r.ok) throw new Error();
    expect(follows(r.account, { category: 'food', area: 'Gikondo' })).toBe(true);
    expect(follows(r.account, { category: 'food', area: 'Huye' })).toBe(false);
  });
});

describe('story kit and data export', () => {
  it('gives numbers, a quote, cautions and a citation with the date', () => {
    const k = storyKit(P, P.evidence!, 'https://example.org/post/p1', NOW);
    expect(k.facts[0]).toBe('12 people say they have this problem');
    expect(k.citation).toContain('as of 2026-12-19');
    expect(k.citation).toContain('https://example.org/post/p1');
    expect(k.cautions.some((c) => /Confirm/.test(c))).toBe(true);
    expect(kitText(k)).toContain('Quote (anonymous)');
    expect(k.publishable).toBe(true);
  });
  it('sample data is marked not publishable', () => {
    const k = storyKit({ ...P, sample: true }, P.evidence!, '', NOW);
    expect(k.publishable).toBe(false);
    expect(k.cautions.join(' ')).toMatch(/Do not publish/);
  });
  it('CSV has a header, escapes quotes and leaves out the quote text', () => {
    const csv = toCsv([{ p: P, e: P.evidence! }]);
    const [head, row] = csv.split('\n');
    expect(head.startsWith('id,title,area')).toBe(true);
    expect(row).toContain('"No clean water, ""near"" our street"');
    expect(csv).not.toContain('40 minutes');
  });
});
