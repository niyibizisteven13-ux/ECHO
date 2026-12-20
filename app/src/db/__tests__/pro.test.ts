import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Pro is earned (0007_pro.sql): the server counts the work and nobody can make themselves Pro.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0005_social_links.sql', '0007_pro.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
const M = '00000000-0000-0000-0000-0000000000e1'; // member who earns Pro
const N = '00000000-0000-0000-0000-0000000000e2'; // neighbour
const ADMIN = '00000000-0000-0000-0000-0000000000ad';
const PEOPLE = Array.from({ length: 6 }, (_, i) => `00000000-0000-0000-0000-00000000010${i}`);

let db: PGlite;
const as = (uid: string) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
const admin = () => db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
const role = async (uid: string) => (await db.query<{ role: string; pro_since: string | null }>(`select role, pro_since from profiles where id='${uid}'`)).rows[0];
const claim = async () => (await db.query<{ claim_pro: Record<string, number | boolean> }>(`select claim_pro()`)).rows[0].claim_pro;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(SQL);
  await db.exec(`grant usage on schema public to authenticated; grant all on all tables in schema public to authenticated;`);
  await db.exec(`insert into auth.users (id) values ${[M, N, ADMIN, ...PEOPLE].map((x) => `('${x}')`).join(',')};`);
  await db.exec(`update profiles set role='admin' where id='${ADMIN}';`);
});

describe('Pro is earned, checked on the server', () => {
  it('a member can post, say me too and comment, as themselves only', async () => {
    await as(M);
    await db.exec(`insert into posts (author, title) values ('${M}', 'Bus queue in Huye every morning')`);
    await expect(db.exec(`insert into posts (author, title) values ('${N}', 'Posting as someone else')`)).rejects.toThrow();
    await as(N);
    const pid = (await db.query<{ id: string }>(`select id from posts limit 1`)).rows[0].id;
    await db.exec(`insert into metoo (post_id, user_id) values ('${pid}', '${N}')`);
    await db.exec(`insert into comments (post_id, user_id, body) values ('${pid}', '${N}', 'Same at Rubavu')`);
    await expect(db.exec(`insert into comments (post_id, user_id, body) values ('${pid}', '${M}', 'as M')`)).rejects.toThrow();
  });

  it('comments refuse phone numbers and emails', async () => {
    await as(N);
    const pid = (await db.query<{ id: string }>(`select id from posts limit 1`)).rows[0].id;
    await expect(db.exec(`insert into comments (post_id, user_id, body) values ('${pid}', '${N}', 'call 0788 123 456')`)).rejects.toThrow();
    await expect(db.exec(`insert into comments (post_id, user_id, body) values ('${pid}', '${N}', 'mail a@b.com')`)).rejects.toThrow();
  });

  it('nobody makes themselves Pro or contributor by hand', async () => {
    await as(M);
    await expect(db.exec(`update profiles set pro_since = now() where id='${M}'`)).rejects.toThrow();
    await expect(db.exec(`update profiles set role='contributor' where id='${M}'`)).rejects.toThrow();
    expect((await role(M)).pro_since).toBeNull();
  });

  it('claiming too early changes nothing and shows the counts', async () => {
    await as(M);
    const c = await claim();
    expect(c.pro).toBe(false);
    expect(c.posts).toBe(1);
    expect((await role(M)).role).toBe('member');
  });

  it('after the work (and 30 days) claim_pro makes the member a Pro contributor', async () => {
    await as(M);
    for (let i = 0; i < 9; i++) await db.exec(`insert into posts (author, title, stage) values ('${M}', 'Problem number ${i} in Huye', ${i < 3 ? 8 : 0})`);
    const mine = (await db.query<{ id: string }>(`select id from posts where author='${M}' order by created_at limit 3`)).rows;
    for (const p of mine) for (const u of PEOPLE.slice(0, 5)) { await as(u); await db.exec(`insert into metoo (post_id, user_id) values ('${p.id}', '${u}')`); }
    await as(N);
    const theirs = (await db.query<{ id: string }>(`insert into posts (author, title) values ('${N}', 'Neighbour problem to answer') returning id`)).rows[0].id;
    await as(M);
    for (let i = 0; i < 20; i++) await db.exec(`insert into comments (post_id, user_id, body) values ('${theirs}', '${M}', 'Answer ${i}')`);
    // Own me too and comments on own posts do not count.
    await db.exec(`insert into metoo (post_id, user_id) values ('${mine[0].id}', '${M}')`);
    expect((await claim()).pro).toBe(false); // account too new
    await admin();
    await db.exec(`update profiles set created_at = now() - interval '31 days' where id='${M}'`);
    await as(M);
    const c = await claim();
    expect(c).toMatchObject({ pro: true, posts: 10, proven: 3, answers: 20, solved: 3 });
    const r = await role(M);
    expect(r.role).toBe('contributor');
    expect(r.pro_since).not.toBeNull();
  });

  it('reports from 3 different people block Pro', async () => {
    await admin();
    for (const u of PEOPLE.slice(0, 3)) await db.exec(`insert into reports (target_id, user_id, reason) values ('${N}', '${u}', 'spam')`);
    await as(N);
    const c = (await db.query<{ pro_progress: Record<string, unknown> }>(`select pro_progress()`)).rows[0].pro_progress;
    expect(c.reports).toBe(3);
    expect(c.met).toBe(false);
  });

  it('only my own progress can be read; the counter is not callable', async () => {
    await as(N);
    await expect(db.exec(`select pro_counts('${M}')`)).rejects.toThrow();
  });

  it('an admin can remove Pro', async () => {
    await as(ADMIN);
    await db.exec(`update profiles set pro_since = null, role = 'member' where id='${M}'`);
    expect((await role(M)).pro_since).toBeNull();
  });
});
