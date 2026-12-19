import { describe, expect, it } from 'vitest';
import { makeAccount } from '@/accounts/account';
import { checkEmail, cleanCode, maskEmail } from '../email';
import { fromRow, merge, pullProfile, pushProfile, toRow, type ProfileRow } from '../profile';

const acct = () => { const r = makeAccount({ name: 'Aline', bio: 'Health reporter', roles: ['journalist'], org: 'Kigali Daily', topics: ['water'] }, 1); if (!r.ok) throw new Error(); return r.account; };
const row: ProfileRow = { id: 'u1', display_name: 'Aline', bio: 'Health reporter', roles: '{journalist,bogus}', org_name: 'Kigali Daily', area: 'Huye', topics: '{water}', verified: true, created_at: '2026-12-19T10:00:00Z' };

describe('email code login', () => {
  it('checks emails and refuses phone numbers as names', () => {
    expect(checkEmail(' Aline@Example.org ')).toEqual({ ok: true, email: 'aline@example.org' });
    expect(checkEmail('aline@')).toMatchObject({ ok: false });
    expect(checkEmail('0788123456@gmail.com')).toMatchObject({ ok: false });
  });
  it('hides the email and cleans pasted codes', () => {
    expect(maskEmail('aline@example.org')).toBe('a•••@example.org');
    expect(cleanCode('091 305')).toBe('091305');
    expect(cleanCode('12345678')).toBe('123456');
  });
});

describe('profile sync', () => {
  it('never sends role or verified to the server', () => {
    const r = toRow(acct());
    expect(r).toEqual({ display_name: 'Aline', bio: 'Health reporter', roles: ['journalist'], org_name: 'Kigali Daily', area: '', topics: ['water'] });
    expect('verified' in r || 'role' in r).toBe(false);
  });
  it('reads a server row, drops unknown roles, keeps server verification', () => {
    const a = fromRow(row)!;
    expect(a.roles).toEqual(['journalist']);
    expect(a.topics).toEqual(['water']);
    expect(a.userId).toBe('u1');
    expect(a.verified).toBe(true);
  });
  it('a new user with no name yet has no profile', () => {
    expect(fromRow({ ...row, display_name: '' })).toBeNull();
  });
  it('server profile wins; otherwise the phone profile is sent up', () => {
    const local = acct(), server = fromRow(row);
    expect(merge(local, server)).toEqual({ account: server, push: false });
    expect(merge(local, null)).toEqual({ account: local, push: true });
    expect(merge(null, null)).toEqual({ account: null, push: false });
  });
  it('talks to the profiles table only for this user', async () => {
    const calls: string[] = [];
    const fake = {
      from: (t: string) => {
        calls.push('from:' + t);
        const q = {
          select: () => q, update: (v: unknown) => { calls.push('update:' + JSON.stringify(v)); return q; },
          eq: (k: string, v: string) => { calls.push(`eq:${k}=${v}`); return Object.assign(Promise.resolve({ error: null }), q); },
          maybeSingle: async () => ({ data: row, error: null }),
        };
        return q;
      },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = fake as any;
    expect((await pullProfile(sb, 'u1'))?.name).toBe('Aline');
    expect(await pushProfile(sb, 'u1', acct())).toBe(true);
    expect(calls.filter((c) => c.startsWith('eq:'))).toEqual(['eq:id=u1', 'eq:id=u1']);
    expect(calls.some((c) => c.includes('"verified"'))).toBe(false);
  });
});
