import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Runs the real migration in an in-memory Postgres and checks the access rules.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0005_social_links.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
const A = '00000000-0000-0000-0000-00000000000a'; // contributor
const B = '00000000-0000-0000-0000-00000000000b'; // plain member
const ADMIN = '00000000-0000-0000-0000-0000000000ad';

let db: PGlite;
const as = async (uid: string | null) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); set role authenticated;`);
};
const admin = () => db.exec('reset role');

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(SQL);
  await db.exec(`grant usage on schema public to authenticated; grant all on all tables in schema public to authenticated;`);
  await db.exec(`insert into auth.users (id) values ('${A}'), ('${B}'), ('${ADMIN}');`);
  await db.exec(`update profiles set role='contributor' where id='${A}'; update profiles set role='admin' where id='${ADMIN}';`);
});

describe('access rules', () => {
  it('new users start as members', async () => {
    await admin();
    const r = await db.query<{ role: string }>(`select role from profiles where id='${B}'`);
    expect(r.rows[0].role).toBe('member');
  });

  it('a contributor can post as themselves', async () => {
    await as(A);
    await db.exec(`insert into posts (author, title) values ('${A}', 'Moto riders lose money daily')`);
  });

  it('a plain member cannot post', async () => {
    await as(B);
    await expect(db.exec(`insert into posts (author, title) values ('${B}', 'Member tries to post')`)).rejects.toThrow();
  });

  it('a contributor cannot post as someone else', async () => {
    await as(A);
    await expect(db.exec(`insert into posts (author, title) values ('${B}', 'Pretend to be B')`)).rejects.toThrow();
  });

  it('nobody can promote themselves', async () => {
    await as(B);
    await expect(db.exec(`update profiles set role='admin' where id='${B}'`)).rejects.toThrow();
    await admin();
    const r = await db.query<{ role: string }>(`select role from profiles where id='${B}'`);
    expect(r.rows[0].role).toBe('member');
  });

  it('everyone can read posts', async () => {
    await as(B);
    const r = await db.query(`select id from posts`);
    expect(r.rows.length).toBe(1);
  });

  it('journey data is private to the poster and squad', async () => {
    await admin();
    const pid = (await db.query<{ id: string }>(`select id from posts limit 1`)).rows[0].id;
    await as(A);
    await db.exec(`insert into journey (post_id, key, value, user_id) values ('${pid}', 'who', '"Moto riders"', '${A}')`);
    await as(B);
    expect((await db.query(`select * from journey`)).rows.length).toBe(0);
    await as(A);
    expect((await db.query(`select * from journey`)).rows.length).toBe(1);
  });

  it('a mentor cannot verify themselves, an admin can', async () => {
    await as(A);
    await expect(db.exec(`insert into mentors (user_id, verified) values ('${A}', true)`)).rejects.toThrow();
    await db.exec(`insert into mentors (user_id) values ('${A}')`);
    await expect(db.exec(`update mentors set verified = true where user_id='${A}'`)).rejects.toThrow();
    await admin();
    expect((await db.query<{ verified: boolean }>(`select verified from mentors where user_id='${A}'`)).rows[0].verified).toBe(false);
    await as(ADMIN);
    await db.exec(`update mentors set verified = true, verified_by='${ADMIN}', verified_at=now() where user_id='${A}'`);
    await admin();
    expect((await db.query<{ verified: boolean }>(`select verified from mentors where user_id='${A}'`)).rows[0].verified).toBe(true);
  });

  it('only https source links are accepted', async () => {
    await as(A);
    await expect(db.exec(`insert into posts (author, title, src_url) values ('${A}', 'Bad link post here', 'javascript:alert(1)')`)).rejects.toThrow();
  });
});

describe('accounts', () => {
  it('anyone can add roles to their bio', async () => {
    await as(B);
    await db.exec(`update profiles set roles='{journalist,researcher}', bio='Health reporter', org_name='Kigali Today' where id='${B}'`);
    const r = await db.query<{ roles: string[]; verified: boolean }>(`select roles::text[] as roles, verified from profiles where id='${B}'`);
    expect(r.rows[0]).toEqual({ roles: ['journalist', 'researcher'], verified: false });
  });
  it('a role does not give write access', async () => {
    await as(B);
    await expect(db.exec(`insert into posts (author, title) values ('${B}', 'Journalist without invite')`)).rejects.toThrow();
  });
  it('nobody verifies themselves', async () => {
    await as(B);
    await expect(db.exec(`update profiles set verified=true where id='${B}'`)).rejects.toThrow();
  });
  it('no phone numbers in profiles', async () => {
    await as(B);
    await expect(db.exec(`update profiles set bio='Call 0788 123 456' where id='${B}'`)).rejects.toThrow();
  });
  it('an admin verifies; changing the organization drops it', async () => {
    await as(ADMIN);
    await db.exec(`update profiles set verified=true, verified_by='${ADMIN}', verified_at=now() where id='${B}'`);
    await as(B);
    await db.exec(`update profiles set area='Huye' where id='${B}'`);
    let r = await db.query<{ verified: boolean }>(`select verified from profiles where id='${B}'`);
    expect(r.rows[0].verified).toBe(true);
    await db.exec(`update profiles set roles='{journalist}' where id='${B}'`);
    r = await db.query<{ verified: boolean }>(`select verified from profiles where id='${B}'`);
    expect(r.rows[0].verified).toBe(false);
  });
  it('only verified organizations can say they are on it', async () => {
    await admin();
    const post = (await db.query<{ id: string }>(`select id from posts limit 1`)).rows[0].id;
    await as(A);
    await db.exec(`update profiles set roles='{organization}', org_name='Water NGO' where id='${A}'`);
    await expect(db.exec(`insert into adoptions (post_id, user_id) values ('${post}', '${A}')`)).rejects.toThrow();
    await as(ADMIN);
    await db.exec(`update profiles set verified=true where id='${A}'`);
    await as(A);
    await db.exec(`insert into adoptions (post_id, user_id) values ('${post}', '${A}')`);
    await as(B);
    await expect(db.exec(`insert into adoptions (post_id, user_id) values ('${post}', '${A}')`)).rejects.toThrow();
  });
  it('verification requests are private and start pending', async () => {
    await as(B);
    await db.exec(`insert into verify_requests (user_id, role, evidence_url) values ('${B}', 'journalist', 'https://example.org/card')`);
    await expect(db.exec(`insert into verify_requests (user_id, role, status) values ('${B}', 'journalist', 'approved')`)).rejects.toThrow();
    await expect(db.exec(`insert into verify_requests (user_id, role, evidence_url) values ('${B}', 'journalist', 'http://x.org')`)).rejects.toThrow();
    await as(A);
    const r = await db.query(`select * from verify_requests`);
    expect(r.rows.length).toBe(0);
  });
});


describe('links from other apps (0005)', () => {
  it('a contributor can post a YouTube link with its id', async () => {
    await as(A);
    await db.exec(`insert into posts (author, title, src_kind, src_url, src_id) values ('${A}', 'Clay pot cooler video', 'youtube', 'https://www.youtube.com/watch?v=abcDEF12345', 'abcDEF12345')`);
    await db.exec(`insert into posts (author, title, src_kind, src_url, src_id) values ('${A}', 'A reel from Huye', 'instagram', 'https://www.instagram.com/reel/C1a2b3/', 'C1a2b3')`);
  });

  it('a plain member still cannot post a link', async () => {
    await as(B);
    await expect(db.exec(`insert into posts (author, title, src_kind, src_url, src_id) values ('${B}', 'Member link post', 'youtube', 'https://youtu.be/abcDEF12345', 'abcDEF12345')`)).rejects.toThrow();
  });

  it('the link must be on that platform, and the id must be plain', async () => {
    await as(A);
    await expect(db.exec(`insert into posts (author, title, src_kind, src_url, src_id) values ('${A}', 'Wrong host link', 'youtube', 'https://evil.com/watch?v=abc', 'abc')`)).rejects.toThrow();
    await expect(db.exec(`insert into posts (author, title, src_kind, src_url, src_id) values ('${A}', 'Bad id in link', 'tiktok', 'https://www.tiktok.com/@a/video/1', '../x')`)).rejects.toThrow();
    await expect(db.exec(`insert into posts (author, title, src_kind, src_url) values ('${A}', 'Embed with no id', 'x', 'https://x.com/a/status/1')`)).rejects.toThrow();
    await expect(db.exec(`insert into posts (author, title, src_kind, src_url, src_id) values ('${A}', 'Unknown platform', 'myspace', 'https://myspace.com/a', 'a')`)).rejects.toThrow();
  });
});
