import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Safety (0008_safety.sql): reports, auto-hide after 3 people, reviewers decide, appeals, idea credit.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0005_social_links.sql', '0007_pro.sql', '0008_safety.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
const AUTHOR = '00000000-0000-0000-0000-0000000000f1';
const ADMIN = '00000000-0000-0000-0000-0000000000ad';
const R = ['00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000f4'];

let db: PGlite;
const as = (uid: string) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
const report = (uid: string, target: string, extra = '') => db.exec(`insert into reports (target_id, user_id, kind, why, reason${extra ? ', original_post' : ''}) values ('${target}', '${uid}', 'post', '${extra ? 'copied_idea' : 'spam'}', ''${extra ? `, '${extra}'` : ''})`);
const visible = async (uid: string, id: string) => { await as(uid); return (await db.query(`select id from posts where id='${id}'`)).rows.length === 1; };
let post = '';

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
  await db.exec(`insert into auth.users (id) values ${[AUTHOR, ADMIN, ...R].map((x) => `('${x}')`).join(',')};`);
  await db.exec(`update profiles set role='admin' where id='${ADMIN}';`);
  await as(AUTHOR);
  post = (await db.query<{ id: string }>(`insert into posts (author, title) values ('${AUTHOR}', 'Send money first and double it') returning id`)).rows[0].id;
});

describe('reports and review', () => {
  it('one report per person, and only as yourself', async () => {
    await as(R[0]);
    await report(R[0], post);
    await expect(report(R[0], post)).rejects.toThrow();
    await expect(report(R[1], post)).rejects.toThrow();
    expect(await visible(R[1], post)).toBe(true);
  });

  it('reporters cannot read other people\'s reports', async () => {
    await as(R[1]);
    expect((await db.query(`select * from reports`)).rows.length).toBe(0);
  });

  it('3 different people hide the post at once; the author still sees it and cannot unhide it', async () => {
    await as(R[1]); await report(R[1], post);
    await as(R[2]); await report(R[2], post);
    expect(await visible(R[0], post)).toBe(false);
    expect(await visible(AUTHOR, post)).toBe(true);
    await as(AUTHOR);
    await expect(db.exec(`update posts set hidden=false where id='${post}'`)).rejects.toThrow();
  });

  it('the author can appeal once; a reviewer sees the queue and brings it back', async () => {
    await as(AUTHOR);
    await db.exec(`insert into appeals (target_id, user_id, note) values ('${post}', '${AUTHOR}', 'It was a joke about scams')`);
    await expect(db.exec(`insert into appeals (target_id, user_id) values ('${post}', '${AUTHOR}')`)).rejects.toThrow();
    await as(R[0]);
    await expect(db.exec(`select decide_reports('${post}', false)`)).rejects.toThrow();
    await as(ADMIN);
    const q = await db.query<{ reporters: number }>(`select reporters from review_queue`);
    expect(Number(q.rows[0].reporters)).toBe(3);
    await db.exec(`select decide_reports('${post}', false)`);
    expect(await visible(R[0], post)).toBe(true);
    await as(ADMIN);
    expect((await db.query(`select status from appeals`)).rows[0]).toMatchObject({ status: 'accepted' });
    expect((await db.query(`select * from review_queue`)).rows.length).toBe(0);
  });

  it('dismissed reports do not count against Pro', async () => {
    await as(AUTHOR);
    const c = (await db.query<{ pro_progress: { reports: number } }>(`select pro_progress()`)).rows[0].pro_progress;
    expect(c.reports).toBe(0);
  });
});

describe('idea credit', () => {
  it('"copied my idea" needs my own post, made earlier than the copy', async () => {
    await as(R[0]);
    const mine = (await db.query<{ id: string }>(`insert into posts (author, title, created_at) values ('${R[0]}', 'Solar dryer for mangoes', now() - interval '3 days') returning id`)).rows[0].id;
    await as(R[1]);
    const copy = (await db.query<{ id: string }>(`insert into posts (author, title) values ('${R[1]}', 'Solar dryer for mangoes too') returning id`)).rows[0].id;
    await as(R[2]);
    await expect(report(R[2], copy, mine)).rejects.toThrow(); // not R2's idea
    await as(R[0]);
    await expect(db.exec(`insert into reports (target_id, user_id, kind, why, reason) values ('${copy}', '${R[0]}', 'post', 'copied_idea', '')`)).rejects.toThrow(); // no original
    await report(R[0], copy, mine);
    await as(R[1]);
    await expect(report(R[1], mine, copy)).rejects.toThrow(); // the later post cannot claim the earlier one
  });
});
