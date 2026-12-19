import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Paid help rules (0004) in a real in-memory Postgres: who may ask, price, pay, deliver, confirm and chat.
const MIG = join(__dirname, '../../../../supabase/migrations');
const SQL = ['0001_init.sql', '0002_accounts.sql', '0004_paid_help.sql'].map((f) => readFileSync(join(MIG, f), 'utf8')).join('\n');
const HELPER = '00000000-0000-0000-0000-00000000000a'; // contributor
const SOLVER = '00000000-0000-0000-0000-00000000000b'; // member
const OTHER = '00000000-0000-0000-0000-00000000000c'; // member, not in the request

let db: PGlite;
const as = (uid: string) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
const server = () => db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
const fails = async (q: string) => { let err = ''; try { await db.exec(q); } catch (e) { err = (e as Error).message; } return err; };
const status = async (id: string) => { await server(); return (await db.query<{ status: string; fee_rwf: number; payout_rwf: number }>(`select status, fee_rwf, payout_rwf from help_requests where id='${id}'`)).rows[0]; };

async function open(): Promise<string> {
  await as(SOLVER);
  const r = await db.query<{ id: string }>(`insert into help_requests (solver, helper, ask) values ('${SOLVER}', '${HELPER}', 'Find 3 cheaper fuel suppliers') returning id`);
  return r.rows[0].id;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(SQL);
  await db.exec(`grant usage on schema public to authenticated;`);
  await db.exec(`insert into auth.users (id) values ('${HELPER}'), ('${SOLVER}'), ('${OTHER}');`);
  await db.exec(`update profiles set role='contributor' where id='${HELPER}';`);
});

describe('paid help rules', () => {
  it('a member can ask a contributor, not another member', async () => {
    expect(await open()).toBeTruthy();
    await as(SOLVER);
    expect(await fails(`insert into help_requests (solver, helper, ask) values ('${SOLVER}', '${OTHER}', 'Help me with this please')`)).toMatch(/row-level security/);
    expect(await fails(`insert into help_requests (solver, helper, ask) values ('${HELPER}', '${HELPER}', 'Pretend to be someone else')`)).not.toBe('');
  });

  it('only the helper sets the price; the fee is worked out by the database', async () => {
    const id = await open();
    await as(SOLVER);
    expect(await fails(`update help_requests set status='priced', price_rwf=500 where id='${id}'`)).toMatch(/helper/);
    await as(HELPER);
    await db.exec(`update help_requests set status='priced', price_rwf=5000, fee_rwf=0, payout_rwf=5000 where id='${id}'`);
    expect(await status(id)).toMatchObject({ status: 'priced', fee_rwf: 500, payout_rwf: 4500 });
    await as(HELPER);
    expect(await fails(`update help_requests set price_rwf=9000 where id='${id}'`)).toMatch(/once/);
  });

  it('nobody can mark it paid by tapping; the server records the payment', async () => {
    const id = await open();
    await as(HELPER); await db.exec(`update help_requests set status='priced', price_rwf=5000 where id='${id}'`);
    await as(SOLVER);
    expect(await fails(`update help_requests set status='paid' where id='${id}'`)).toMatch(/not allowed/);
    expect(await fails(`insert into payments (request_id, provider, provider_ref, amount_rwf, status) values ('${id}', 'x', 'r1', 5000, 'succeeded')`)).not.toBe('');
    await server();
    await db.exec(`insert into payments (request_id, provider, provider_ref, amount_rwf, status) values ('${id}', 'practice', 'r-${id}', 5000, 'succeeded'); update help_requests set status='paid' where id='${id}'`);
    expect((await status(id)).status).toBe('paid');
  });

  it('helper delivers, solver confirms, payout becomes due', async () => {
    const id = await open();
    await as(HELPER); await db.exec(`update help_requests set status='priced', price_rwf=10000 where id='${id}'`);
    await server(); await db.exec(`update help_requests set status='paid' where id='${id}'`);
    await as(SOLVER);
    expect(await fails(`update help_requests set status='delivered' where id='${id}'`)).toMatch(/not allowed/);
    await as(HELPER);
    expect(await fails(`update help_requests set status='done' where id='${id}'`)).toMatch(/not allowed/);
    await db.exec(`update help_requests set status='delivered' where id='${id}'`);
    await as(SOLVER); await db.exec(`update help_requests set status='done' where id='${id}'`);
    await as(HELPER);
    const p = await db.query<{ amount_rwf: number; status: string }>(`select amount_rwf, status from payouts where request_id='${id}'`);
    expect(p.rows[0]).toEqual({ amount_rwf: 9000, status: 'due' });
    await as(SOLVER);
    expect((await db.query(`select 1 from payouts where request_id='${id}'`)).rows).toHaveLength(0);
  });

  it('chat: only the two people, no phone numbers or emails', async () => {
    const id = await open();
    await as(SOLVER);
    await db.exec(`insert into help_messages (request_id, author, body) values ('${id}', '${SOLVER}', 'Which area of Huye?')`);
    expect(await fails(`insert into help_messages (request_id, author, body) values ('${id}', '${SOLVER}', 'call 078 123 4567')`)).toMatch(/check/);
    expect(await fails(`insert into help_messages (request_id, author, body) values ('${id}', '${SOLVER}', 'mail me a@b.com')`)).toMatch(/check/);
    expect(await fails(`insert into help_messages (request_id, author, body, via) values ('${id}', '${SOLVER}', 'pretend whatsapp', 'whatsapp')`)).toMatch(/row-level security/);
    await as(OTHER);
    expect((await db.query(`select 1 from help_messages where request_id='${id}'`)).rows).toHaveLength(0);
    expect((await db.query(`select 1 from help_requests where id='${id}'`)).rows).toHaveLength(0);
    expect(await fails(`insert into help_messages (request_id, author, body) values ('${id}', '${OTHER}', 'hello there')`)).toMatch(/row-level security/);
  });

  it('contact details are server only', async () => {
    await server();
    await db.exec(`insert into contact_points (user_id, phone_hash, phone_enc) values ('${SOLVER}', 'h1', 'enc:x')`);
    await as(SOLVER);
    expect(await fails(`select * from contact_points`)).toMatch(/permission denied/);
  });
});
