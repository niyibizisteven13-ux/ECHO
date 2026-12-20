import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// The bots' tables (0006) in a real in-memory Postgres: the server writes them, no signed-in user can read them.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0003_grants.sql', '0006_bot_store.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; -- as in Supabase
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(SQL);
  await db.exec(`insert into bot_contacts (id, data) values ('c1', '{"channels":{}}');
    insert into bot_queue (contact_id, action, send_at) values ('c1', '{"template":"oasis_reply"}', now());
    insert into bot_threads (request_id, solver, helper, data) values ('r1', 'c1', 'c2', '{}');`);
});

describe('bot tables', () => {
  for (const role of ['anon', 'authenticated']) {
    it(`${role} cannot read or write contacts, the queue or chats`, async () => {
      for (const t of ['bot_contacts', 'bot_queue', 'bot_threads']) {
        await db.exec(`set role ${role}`);
        await expect(db.query(`select * from ${t}`)).rejects.toThrow(/permission denied/);
        await expect(db.exec(`delete from ${t}`)).rejects.toThrow(/permission denied/);
        await db.exec('reset role');
      }
    });
  }
  it('the server role can', async () => {
    await db.exec('set role service_role');
    const r = await db.query<{ n: number }>('select count(*)::int as n from bot_queue where not done');
    expect(r.rows[0].n).toBe(1);
    await db.exec('reset role');
  });
});
