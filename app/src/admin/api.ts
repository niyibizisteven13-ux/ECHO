'use client';
import { supabase } from '@/auth/client';
import { loadAccount, saveAccount } from '@/accounts/account';
import { emit } from '@/lib/bus';

/**
 * The server said this sign-in is an admin (grant_admin, 0012_owner_badge.sql: verified and Pro).
 * Show the same on this phone: the blue badge and Pro, not practice.
 */
export function markAdminOnPhone(now = Date.now()) {
  const a = loadAccount();
  if (a && !a.verified) saveAccount({ ...a, verified: true });
  try {
    const old = JSON.parse(localStorage.getItem('echo:pro') || 'null') as { since?: number } | null;
    localStorage.setItem('echo:pro', JSON.stringify({ since: typeof old?.since === 'number' ? old.since : now, practice: false }));
  } catch { /* full */ }
  emit();
}

/** What the admin home shows. Every number and list is read with the admin's own sign-in; the database rules decide. */
export interface Stats { people: number; new_week: number; pros: number; posts: number; hidden: number; reports: number; appeals: number; verify: number }
export interface QueueItem { target_id: string; kind: string; reporters: number; reasons: string[]; first_at: string; title?: string }
export interface Appeal { id: string; target_id: string; note: string; created_at: string }
export interface VerifyReq { id: string; role: string; note: string; evidence_url: string | null; created_at: string; who: string }
export interface Person { id: string; display_name: string; role: string; pro_since: string | null; verified: boolean }

export type AdminState =
  | { kind: 'off' } | { kind: 'signin' } | { kind: 'no' } | { kind: 'error'; message: string }
  | { kind: 'yes'; stats: Stats; queue: QueueItem[]; appeals: Appeal[]; verify: VerifyReq[] };

export async function loadAdmin(): Promise<AdminState> {
  const sb = await supabase();
  if (!sb) return { kind: 'off' };
  const { data } = await sb.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { kind: 'signin' };
  const r = await fetch('/api/admin/claim', { method: 'POST', headers: { authorization: `Bearer ${token}` } }).catch(() => null);
  if (!r) return { kind: 'error', message: 'No connection.' };
  if (r.status === 503) return { kind: 'off' };
  if (!r.ok) return { kind: 'no' };
  markAdminOnPhone();
  const [s, q, a, v] = await Promise.all([
    sb.rpc('admin_stats'),
    sb.from('review_queue').select('target_id, kind, reporters, reasons, first_at').limit(50),
    sb.from('appeals').select('id, target_id, note, created_at').eq('status', 'open').order('created_at').limit(50),
    sb.from('verify_requests').select('id, role, note, evidence_url, created_at, profiles(display_name, org_name)').eq('status', 'pending').order('created_at').limit(50),
  ]);
  if (s.error) return { kind: 'error', message: s.error.message };
  const queue = (q.data ?? []) as QueueItem[];
  const ids = queue.map((x) => x.target_id);
  if (ids.length) {
    const t = await sb.from('posts').select('id, title').in('id', ids);
    const title = new Map(((t.data ?? []) as Array<{ id: string; title: string }>).map((x) => [x.id, x.title]));
    for (const x of queue) x.title = title.get(x.target_id);
  }
  type V = Omit<VerifyReq, 'who'> & { profiles: { display_name: string; org_name: string } | null };
  return {
    kind: 'yes', stats: s.data as Stats, queue, appeals: (a.data ?? []) as Appeal[],
    verify: ((v.data ?? []) as unknown as V[]).map(({ profiles, ...x }) => ({ ...x, who: profiles?.org_name || profiles?.display_name || 'Someone' })),
  };
}

const call = async (fn: string, args: Record<string, unknown>) => {
  const sb = await supabase();
  if (!sb) return 'Not connected.';
  const { error } = await sb.rpc(fn, args);
  return error ? error.message : null;
};
export const decideReports = (target: string, keepHidden: boolean) => call('decide_reports', { target, keep_hidden: keepHidden });
export const answerAppeal = (appeal: string, accept: boolean) => call('admin_appeal', { appeal, accept });
export const verifyRequest = (req: string, approve: boolean) => call('admin_verify', { req, approve });
export const removePro = (uid: string) => call('admin_remove_pro', { uid });

export async function findPeople(q: string): Promise<Person[]> {
  const sb = await supabase();
  if (!sb || q.trim().length < 2) return [];
  const { data } = await sb.from('profiles').select('id, display_name, role, pro_since, verified').ilike('display_name', `%${q.trim().replace(/[%_,()]/g, '')}%`).limit(20);
  return (data ?? []) as Person[];
}
