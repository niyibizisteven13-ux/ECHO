import type { SupabaseClient } from '@supabase/supabase-js';
import { makeAccount } from '@/accounts/account';
import { ROLES, type Account, type Role } from '@/accounts/types';

/** The row in the profiles table (see supabase/migrations). Role and verification are set by admins only. */
export interface ProfileRow {
  id: string;
  display_name: string;
  bio: string;
  roles: string[] | string;
  org_name: string;
  area: string;
  topics: string[] | string;
  verified: boolean;
  created_at?: string;
}

/** Postgres arrays can arrive as '{a,b}' text. */
const arr = (v: string[] | string | null | undefined): string[] =>
  Array.isArray(v) ? v : typeof v === 'string' ? v.replace(/^\{|\}$/g, '').split(',').map((x) => x.replace(/^"|"$/g, '')).filter(Boolean) : [];

/** What we write. Never role or verified: the server refuses those from a user. */
export function toRow(a: Account): Omit<ProfileRow, 'id' | 'verified' | 'created_at'> {
  return { display_name: a.name, bio: a.bio ?? '', roles: a.roles, org_name: a.org ?? '', area: a.area ?? '', topics: a.topics };
}

/** A server row as an account on this phone. Null when the person has not set a name yet. */
export function fromRow(r: ProfileRow): Account | null {
  const ids = new Set(ROLES.map((x) => x.id));
  const res = makeAccount({
    name: r.display_name, bio: r.bio, org: r.org_name, area: r.area, topics: arr(r.topics),
    roles: arr(r.roles).filter((x): x is Role => ids.has(x as Role)),
  }, r.created_at ? Date.parse(r.created_at) : Date.now(), r.id);
  if (!res.ok) return null;
  return { ...res.account, userId: r.id, verified: !!r.verified };
}

/**
 * After sign-in: if the server already has a profile, use it; otherwise send the one on this phone.
 * Returns the account to keep and where it came from.
 */
export function merge(local: Account | null, server: Account | null): { account: Account | null; push: boolean } {
  if (server) return { account: server, push: false };
  if (local) return { account: local, push: true };
  return { account: null, push: false };
}

export async function pullProfile(sb: SupabaseClient, userId: string): Promise<Account | null> {
  const { data, error } = await sb.from('profiles').select('id, display_name, bio, roles, org_name, area, topics, verified, created_at').eq('id', userId).maybeSingle();
  if (error || !data) return null;
  return fromRow(data as ProfileRow);
}

export async function pushProfile(sb: SupabaseClient, userId: string, a: Account): Promise<boolean> {
  const { error } = await sb.from('profiles').update(toRow(a)).eq('id', userId);
  return !error;
}
