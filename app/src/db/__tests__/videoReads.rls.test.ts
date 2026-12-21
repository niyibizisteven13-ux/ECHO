import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Oasis's video readings (0011): anyone may read them, only the server writes, keys and links are checked.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0003_grants.sql', '0011_video_reads.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(SQL);
  await db.exec(`grant all on video_reads to service_role;`);
  await db.exec(`insert into video_reads (video, url, facts, read) values ('youtube:dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', '{}', '{"summary":"s"}')`);
});

describe('video_reads', () => {
  for (const role of ['anon', 'authenticated']) {
    it(`${role} can read but never write`, async () => {
      await db.exec(`set role ${role}`);
      const r = await db.query<{ n: number }>('select count(*)::int as n from video_reads');
      expect(r.rows[0].n).toBe(1);
      await expect(db.exec(`insert into video_reads (video, url, facts, read) values ('youtube:abc', 'https://y.example', '{}', '{}')`)).rejects.toThrow(/permission denied/);
      await expect(db.exec(`update video_reads set read = '{}'`)).rejects.toThrow(/permission denied/);
      await expect(db.exec(`delete from video_reads`)).rejects.toThrow(/permission denied/);
      await db.exec('reset role');
    });
  }
  it('checks the video key and the link', async () => {
    await expect(db.exec(`insert into video_reads (video, url, facts, read) values ('evil:x', 'https://a.example', '{}', '{}')`)).rejects.toThrow(/check/);
    await expect(db.exec(`insert into video_reads (video, url, facts, read) values ('youtube:abc', 'http://a.example', '{}', '{}')`)).rejects.toThrow(/check/);
  });
});
