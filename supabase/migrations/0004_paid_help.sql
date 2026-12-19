-- Paid help (owner decision, December 2026): a solver pays Echo, Echo keeps a fee and pays the helper
-- once the solver confirms the work. Money is moved only by a licensed payment company; this database
-- records it. "paid", "refunded" and payouts are written by the server (service role) after the company
-- confirms, never by a person's tap.
--
-- Write access: members may open a help request and chat in their own requests (a narrow exception to
-- "only contributors write"). Only contributors, mentors and admins can be asked for paid help.

create type help_status as enum ('asked', 'priced', 'paid', 'delivered', 'done', 'declined', 'refunded');

create or replace function role_of(uid uuid) returns user_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = uid), 'member'::user_role)
$$;

create table help_requests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts (id) on delete set null,
  solver uuid not null references profiles (id) on delete cascade,
  helper uuid not null references profiles (id) on delete cascade,
  ask text not null check (char_length(ask) between 8 and 500),
  status help_status not null default 'asked',
  price_rwf integer check (price_rwf between 500 and 500000),
  fee_rwf integer,
  payout_rwf integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (solver <> helper)
);
create index help_requests_solver on help_requests (solver, updated_at desc);
create index help_requests_helper on help_requests (helper, updated_at desc);

create table help_messages (
  id bigint generated always as identity primary key,
  request_id uuid not null references help_requests (id) on delete cascade,
  author uuid references profiles (id) on delete set null,
  via text not null default 'app' check (via in ('app', 'whatsapp', 'email')),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  -- The bot passes messages, so nobody needs a phone number or email in the chat.
  check (body !~ '(\+?\d[\s().-]?){9,}'),
  check (body !~* '[^\s@]+@[^\s@]+\.[a-z]{2,}')
);
create index help_messages_request on help_messages (request_id, created_at);

-- Written only by the server after the payment company answers.
create table payments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references help_requests (id) on delete restrict,
  provider text not null,
  provider_ref text not null unique,
  amount_rwf integer not null check (amount_rwf > 0),
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  practice boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table payouts (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references help_requests (id) on delete restrict,
  helper uuid not null references profiles (id) on delete restrict,
  amount_rwf integer not null check (amount_rwf > 0),
  status text not null default 'due' check (status in ('due', 'sent', 'failed')),
  provider_ref text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

-- How the bot reaches a person, given with consent. Server only: no policy lets anyone read it.
-- The number is encrypted by the server (AES-256-GCM) and looked up by a salted hash.
create table contact_points (
  user_id uuid primary key references profiles (id) on delete cascade,
  phone_hash text unique,
  phone_enc text,
  email_enc text,
  opted_in_at timestamptz not null default now(),
  opted_out_at timestamptz,
  check (phone_enc is not null or email_enc is not null)
);

-- ---------- rules ----------
alter table help_requests enable row level security;
alter table help_messages enable row level security;
alter table payments enable row level security;
alter table payouts enable row level security;
alter table contact_points enable row level security;

create or replace function is_party(req uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from help_requests where id = req and auth.uid() in (solver, helper))
$$;

create policy help_read on help_requests for select using (auth.uid() in (solver, helper) or is_admin());
create policy help_open on help_requests for insert with check (
  solver = auth.uid() and status = 'asked' and price_rwf is null
  and role_of(helper) in ('contributor', 'mentor', 'admin')
);
create policy help_change on help_requests for update using (auth.uid() in (solver, helper)) with check (auth.uid() in (solver, helper));

create policy help_msg_read on help_messages for select using (is_party(request_id) or is_admin());
create policy help_msg_write on help_messages for insert with check (author = auth.uid() and via = 'app' and is_party(request_id));

create policy payments_read on payments for select using (is_party(request_id) or is_admin());
create policy payouts_read on payouts for select using (helper = auth.uid() or is_admin());

-- Each side can only make its own moves; money states come from the server.
create or replace function help_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if new.price_rwf is not null then
    new.fee_rwf := round(new.price_rwf * 0.10);
    new.payout_rwf := new.price_rwf - new.fee_rwf;
  end if;
  new.updated_at := now();
  -- The server (service role, no signed-in user) and admins record what the payment company says.
  if me is null or is_admin() then return new; end if;
  if new.solver <> old.solver or new.helper <> old.helper or new.ask <> old.ask or new.post_id is distinct from old.post_id then
    raise exception 'cannot change who or what';
  end if;
  if new.price_rwf is distinct from old.price_rwf and not (me = old.helper and old.status = 'asked' and new.status = 'priced') then
    raise exception 'only the helper sets the price, once';
  end if;
  if new.status = old.status then return new; end if;
  if me = old.helper and (
       (old.status = 'asked' and new.status = 'priced' and new.price_rwf is not null)
    or (old.status in ('asked', 'priced') and new.status = 'declined')
    or (old.status = 'paid' and new.status = 'delivered')) then return new; end if;
  if me = old.solver and (
       (old.status in ('asked', 'priced') and new.status = 'declined')
    or (old.status = 'delivered' and new.status = 'done')) then return new; end if;
  raise exception 'not allowed: % to %', old.status, new.status;
end $$;
create trigger help_guard before update on help_requests for each row execute function help_guard();

-- When the solver confirms, the helper's payout becomes due (sent by the server through the payment company).
create or replace function help_payout_due() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'done' and old.status <> 'done' and new.payout_rwf > 0 then
    insert into payouts (request_id, helper, amount_rwf) values (new.id, new.helper, new.payout_rwf) on conflict (request_id) do nothing;
  end if;
  return new;
end $$;
create trigger help_payout_due after update on help_requests for each row execute function help_payout_due();

grant select, insert, update on help_requests to authenticated;
grant select, insert on help_messages to authenticated;
grant select on payments, payouts to authenticated;
grant all on help_requests, help_messages, payments, payouts, contact_points to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
