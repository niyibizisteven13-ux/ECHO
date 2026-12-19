import { describe, expect, it } from 'vitest';
import { emptyEvidence } from '@/evidence/types';
import type { StoredProblem } from '@/lib/problems';
import { follows, makeAccount } from '../account';
import { kitText, storyKit, toCsv } from '../story';
import { creditOrigin, ROLES, toolsOf } from '../types';

const NOW = Date.UTC(2026, 11, 19);
const P: StoredProblem = { id: 'p1', at: NOW, title: 'No clean water, "near" our street', area: 'Gikondo', category: 'water', origin: 'direct', quote: 'We walk 40 minutes.',
  evidence: { ...emptyEvidence(), affected: 12, interviews: 4, wouldPay: 3, frequency: 'daily' } };

describe('accounts', () => {
  it('one general account: a name is enough', () => {
    const r = makeAccount({ name: 'Aline' });
    expect(r.ok && r.account.roles).toEqual([]);
  });
  it('roles go in the bio; a journalist role needs an outlet', () => {
    expect(makeAccount({ name: 'Aline', roles: ['journalist'] })).toMatchObject({ ok: false, field: 'org' });
    const r = makeAccount({ name: 'Aline', roles: ['journalist', 'researcher'], org: 'Kigali Daily' });
    expect(r.ok && toolsOf(r.account)).toEqual(new Set(['story']));
    expect(r.ok && creditOrigin(r.account)).toBe('journalism');
  });
  it('blocks phone numbers anywhere, and never starts verified', () => {
    expect(makeAccount({ name: 'Jo', bio: 'Call 0788123456' })).toMatchObject({ ok: false, field: 'bio' });
    const r = makeAccount({ name: 'Eric', roles: ['organization'], org: 'Water NGO', topics: ['water', 'bogus'] });
    expect(r.ok && r.account.verified).toBe(false);
    expect(r.ok && r.account.topics).toEqual(['water']);
  });
  it('drops the organization when no role needs it', () => {
    const r = makeAccount({ name: 'Jo', roles: ['helper'], org: 'Should drop' });
    expect(r.ok && r.account.org).toBeUndefined();
  });
  it('every role has an icon and one word', () => {
    for (const x of ROLES) { expect(x.icon).toBeTruthy(); expect(x.label.split(' ').length).toBe(1); }
  });
  it('follows by topic or area', () => {
    const r = makeAccount({ name: 'Jo', area: 'gikondo' });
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
