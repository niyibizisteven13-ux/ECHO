import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Admin (0010_admin.sql): only the server makes an admin, only admins see numbers and decide.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0005_social_links.sql', '0007_pro.sql', '0008_safety.sql', '0010_admin.sql', '0012_owner_badge.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
const OWNER = '00000000-0000-0000-0000-0000000000a1';
const MEMBER = '00000000-0000-0000-0000-0000000000a2';
const ORG = '00000000-0000-0000-0000-0000000000a3';

let db: PGlite;
const as = (uid: string) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
const server = () => db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role service_role;`);
const role = async (uid: string) => { await server(); return (await db.query<{ role: string }>(`select role from profiles where id='${uid}'`)).rows[0].role; };

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(SQL);
  await db.exec(`grant usage on schema public to authenticated, service_role; grant all on all tables in schema public to authenticated, service_role; grant usage on schema auth to service_role; grant select on auth.users to service_role;`);
  await db.exec(`insert into auth.users (id, email, email_confirmed_at) values ('${OWNER}', 'owner@example.com', now()), ('${MEMBER}', 'member@example.com', null), ('${ORG}', 'org@example.com', now());`);
});

describe('admin', () => {
  it('a member cannot make anyone an admin, nor themselves', async () => {
    await as(MEMBER);
    await expect(db.query(`select grant_admin('member@example.com')`)).rejects.toThrow();
    await expect(db.exec(`update profiles set role='admin' where id='${MEMBER}'`)).rejects.toThrow();
    expect(await role(MEMBER)).toBe('member');
  });

  it('the server makes a confirmed email an admin; an unconfirmed one is refused', async () => {
    await server();
    expect((await db.query<{ ok: boolean }>(`select grant_admin('Owner@Example.com ') as ok`)).rows[0].ok).toBe(true);
    expect((await db.query<{ ok: boolean }>(`select grant_admin('member@example.com') as ok`)).rows[0].ok).toBe(false);
    expect(await role(OWNER)).toBe('admin');
    expect(await role(MEMBER)).toBe('member');
  });

  it('the admin gets the blue badge and Pro; nobody else does', async () => {
    await server();
    const r = await db.query<{ id: string; verified: boolean; pro: boolean }>(`select id, verified, pro_since is not null as pro from profiles where id in ('${OWNER}', '${MEMBER}') order by id`);
    expect(r.rows).toEqual([{ id: OWNER, verified: true, pro: true }, { id: MEMBER, verified: false, pro: false }]);
  });

  it('only admins see the numbers', async () => {
    await as(MEMBER);
    await expect(db.query(`select admin_stats()`)).rejects.toThrow();
    await as(OWNER);
    const s = (await db.query<{ s: Record<string, number> }>(`select admin_stats() as s`)).rows[0].s;
    expect(s.people).toBe(3);
  });

  it('admins verify an organization; members cannot', async () => {
    await as(ORG);
    const req = (await db.query<{ id: string }>(`insert into verify_requests (user_id, role, note) values ('${ORG}', 'organization', 'Letter attached') returning id`)).rows[0].id;
    await as(MEMBER);
    await expect(db.exec(`select admin_verify('${req}', true)`)).rejects.toThrow();
    await as(OWNER);
    await db.exec(`select admin_verify('${req}', true)`);
    await server();
    expect((await db.query<{ verified: boolean }>(`select verified from profiles where id='${ORG}'`)).rows[0].verified).toBe(true);
  });

  it('admins remove Pro; nobody else can', async () => {
    await server();
    await db.exec(`update profiles set pro_since = now(), role = 'contributor' where id='${MEMBER}'`);
    await as(ORG);
    await expect(db.exec(`select admin_remove_pro('${MEMBER}')`)).rejects.toThrow();
    await as(OWNER);
    await db.exec(`select admin_remove_pro('${MEMBER}')`);
    expect(await role(MEMBER)).toBe('member');
  });

  it('photo and banner take https links only', async () => {
    await as(MEMBER);
    await expect(db.exec(`update profiles set photo_url='http://x.example/p.jpg' where id='${MEMBER}'`)).rejects.toThrow();
    await db.exec(`update profiles set banner_url='https://x.example/b.jpg' where id='${MEMBER}'`);
  });
});
