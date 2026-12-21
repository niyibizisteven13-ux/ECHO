/**
 * The bots' store in Postgres (Supabase), so contacts, queued messages and relayed chats survive restarts.
 * Server only, with the service role key: the tables have row level security and no policies (0006_bot_store.sql).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { QueuedAction, Store, Thread } from './store';
import type { Action, Contact, SendResult } from './types';

type Row = { id: number; contact_id: string | null; action: Action; send_at: string; done: boolean; result: SendResult | null };
const toQ = (r: Row): QueuedAction => ({ ...r.action, id: r.id, contactId: r.contact_id ?? undefined, sendAt: Date.parse(r.send_at), done: r.done, result: r.result ?? undefined });
const iso = (ms: number) => new Date(ms).toISOString();
const must = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error('store: ' + r.error.message); return r.data; };

export class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}

  async contact(id: string) {
    const d = must(await this.db.from('bot_contacts').select('data').eq('id', id).maybeSingle());
    return (d?.data as Contact | undefined) ?? null;
  }
  async saveContact(c: Contact) {
    must(await this.db.from('bot_contacts').upsert({ id: c.id, data: c, updated_at: iso(Date.now()) }));
  }
  async enqueue(a: Action, contactId?: string) {
    must(await this.db.from('bot_queue').insert({ contact_id: contactId ?? null, post_id: a.postId, action: a, send_at: iso(a.sendAt) }));
  }
  async due(now: number) {
    const rows = must(await this.db.from('bot_queue').select('id, contact_id, action, send_at, done, result').eq('done', false).lte('send_at', iso(now)).order('id').limit(200));
    return (rows as Row[]).map(toQ);
  }
  async markDone(id: number, r: SendResult) {
    must(await this.db.from('bot_queue').update({ done: true, result: r }).eq('id', id));
  }
  async reschedule(id: number, at: number) {
    must(await this.db.from('bot_queue').update({ send_at: iso(at) }).eq('id', id));
  }
  async log(postId?: string) {
    let q = this.db.from('bot_queue').select('id, contact_id, action, send_at, done, result').order('id', { ascending: false }).limit(200);
    if (postId) q = q.eq('post_id', postId);
    return (must(await q) as Row[]).map(toQ);
  }
  async sentTo(contactId: string) {
    const rows = must(await this.db.from('bot_queue').select('id, contact_id, action, send_at, done, result').eq('contact_id', contactId).eq('done', true).order('id', { ascending: false }).limit(20));
    return (rows as Row[]).map(toQ);
  }
  async thread(requestId: string) {
    const d = must(await this.db.from('bot_threads').select('data').eq('request_id', requestId).maybeSingle());
    return (d?.data as Thread | undefined) ?? null;
  }
  async saveThread(t: Thread) {
    must(await this.db.from('bot_threads').upsert({ request_id: t.requestId, solver: t.solver, helper: t.helper, open: t.open, data: t, last_at: iso(t.msgs.at(-1)?.at ?? Date.now()) }));
  }
  async openThreadFor(contactId: string) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(contactId)) return null;
    const rows = must(await this.db.from('bot_threads').select('request_id').eq('open', true).or(`solver.eq.${contactId},helper.eq.${contactId}`).order('last_at', { ascending: false }).limit(1));
    return (rows as Array<{ request_id: string }>)[0]?.request_id ?? null;
  }
}

/** A Supabase store when the server has the URL and the service role key; otherwise null (memory store, for trying). */
export function supabaseStore(env: Record<string, string | undefined> = process.env): SupabaseStore | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return new SupabaseStore(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}
