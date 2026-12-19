-- Echo schema v1. Rules enforced here, not only in the UI:
--   * only Contributors (and mentors/admins) can write
--   * nobody can promote themselves
--   * mentor verification is admin-only
--   * journey data is private to the poster and their squad
--   * no payments: amounts are records of promises or manual sales entries, never money movement
--   * phone numbers are never stored, only a salted hash id


create type user_role as enum ('member', 'contributor', 'mentor', 'admin');

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role user_role not null default 'member',
  created_at timestamptz not null default now()
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references profiles (id),
  title text not null check (char_length(title) between 5 and 160),
  body text not null default '' check (char_length(body) <= 4000),
  category text not null default '',
  area text not null default '',
  kind text not null default 'need' check (kind in ('need', 'idea')),
  stage smallint not null default 0 check (stage between 0 and 10),
  src_kind text check (src_kind in ('youtube', 'instagram', 'tiktok', 'web')),
  src_url text check (src_url is null or src_url ~ '^https://'),
  credit text not null default '',
  created_at timestamptz not null default now()
);

create table metoo (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table fixed (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- A pledge is a promise to buy. It records a number. It never moves money.
create table pledges (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  would_pay_rwf integer not null default 0 check (would_pay_rwf between 0 and 99999999),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table squad (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  role text not null default '' check (char_length(role) <= 60),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table reactions (
  target_id uuid not null,
  user_id uuid not null references profiles (id),
  emoji text not null check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  primary key (target_id, user_id, emoji)
);

create table price_votes (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  amount_rwf integer not null check (amount_rwf between 0 and 99999999),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- Manual sales log kept by the founder. Not a payment.
create table sales (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  amount_rwf integer not null check (amount_rwf between -99999999 and 99999999),
  channel text not null default 'cash',
  created_at timestamptz not null default now()
);

create table ventures (
  post_id uuid primary key references posts (id) on delete cascade,
  owner uuid not null references profiles (id),
  name text not null default '' check (char_length(name) <= 60),
  pitch text not null default '' check (char_length(pitch) <= 300),
  price_rwf integer not null default 0 check (price_rwf >= 0),
  cost_rwf integer not null default 0 check (cost_rwf >= 0),
  goal_rwf integer not null default 0 check (goal_rwf >= 0),
  created_at timestamptz not null default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  body text not null check (char_length(body) between 1 and 2000),
  is_solution boolean not null default false,
  is_improvement boolean not null default false,
  is_ai boolean not null default false,
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  target_id uuid not null,
  user_id uuid not null references profiles (id),
  reason text not null check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

-- Journey answers per problem: who, today, idea, kit, talks, needs, brief ...
create table journey (
  post_id uuid not null references posts (id) on delete cascade,
  key text not null check (char_length(key) <= 80),
  value jsonb not null default 'null'::jsonb,
  user_id uuid not null references profiles (id),
  updated_at timestamptz not null default now(),
  primary key (post_id, key)
);

create table mentors (
  user_id uuid primary key references profiles (id) on delete cascade,
  bio text not null default '' check (char_length(bio) <= 600),
  areas text[] not null default '{}',
  verified boolean not null default false,
  verified_by uuid references profiles (id),
  verified_at timestamptz
);

-- Every automatic Oasis run, with sources, so answers can be checked.
create table runs (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts (id) on delete cascade,
  kind text not null,
  input jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Taps on "What happened?"
create table outcomes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id),
  mission text not null,
  answer text not null,
  created_at timestamptz not null default now()
);

-- Event bus for automation. Written by the server (service role) only.
create table events (
  id bigint generated always as identity primary key,
  post_id uuid references posts (id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  run_after timestamptz not null default now(),
  processed_at timestamp with time zone,
  created_at timestamptz not null default now()
);
create index events_due on events (run_after) where processed_at is null;

-- WhatsApp contacts: only a salted hash of the number, never the number.
create table wa_contacts (
  phone_hash text primary key,
  user_id uuid references profiles (id) on delete set null,
  opted_in_at timestamptz,
  opted_out_at timestamptz,
  last_nudge_at timestamptz
);

create index posts_created on posts (created_at desc);
create index messages_post on messages (post_id, created_at);
create index sales_post on sales (post_id);

-- ---------- helpers ----------
create or replace function current_role_name() returns user_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = auth.uid()), 'member'::user_role)
$$;

create or replace function is_contributor() returns boolean
language sql stable security definer set search_path = public as $$
  select current_role_name() in ('contributor', 'mentor', 'admin')
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select current_role_name() = 'admin'
$$;

create or replace function on_squad_or_owner(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from posts where id = pid and author = auth.uid())
      or exists (select 1 from squad where post_id = pid and user_id = auth.uid())
$$;

-- New sign-ups become plain members. An admin promotes people to contributor.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- row level security ----------
alter table profiles enable row level security;
alter table posts enable row level security;
alter table metoo enable row level security;
alter table fixed enable row level security;
alter table pledges enable row level security;
alter table squad enable row level security;
alter table reactions enable row level security;
alter table price_votes enable row level security;
alter table sales enable row level security;
alter table ventures enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;
alter table journey enable row level security;
alter table mentors enable row level security;
alter table runs enable row level security;
alter table outcomes enable row level security;
alter table events enable row level security;
alter table wa_contacts enable row level security;

-- profiles: public names, own edits, but nobody changes their own role
create policy profiles_read on profiles for select using (true);
create policy profiles_update_self on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = current_role_name());
create policy profiles_admin_all on profiles for all using (is_admin()) with check (is_admin());

-- public reading of the problem board
create policy posts_read on posts for select using (true);
create policy messages_read on messages for select using (true);
create policy metoo_read on metoo for select using (true);
create policy fixed_read on fixed for select using (true);
create policy pledges_read on pledges for select using (true);
create policy squad_read on squad for select using (true);
create policy reactions_read on reactions for select using (true);
create policy price_votes_read on price_votes for select using (true);
create policy ventures_read on ventures for select using (true);
create policy mentors_read on mentors for select using (true);

-- writing: Contributors only, always as yourself
create policy posts_insert on posts for insert with check (is_contributor() and author = auth.uid());
create policy posts_update on posts for update using (author = auth.uid() and is_contributor()) with check (author = auth.uid());
create policy posts_delete on posts for delete using (author = auth.uid() and is_contributor());

create policy messages_insert on messages for insert with check (is_contributor() and user_id = auth.uid() and is_ai = false);
create policy messages_delete on messages for delete using (user_id = auth.uid());

create policy metoo_write on metoo for insert with check (is_contributor() and user_id = auth.uid());
create policy metoo_delete on metoo for delete using (user_id = auth.uid());
create policy fixed_write on fixed for insert with check (is_contributor() and user_id = auth.uid());
create policy fixed_delete on fixed for delete using (user_id = auth.uid());
create policy pledges_write on pledges for all using (user_id = auth.uid()) with check (is_contributor() and user_id = auth.uid());
create policy squad_write on squad for insert with check (is_contributor() and user_id = auth.uid());
create policy squad_delete on squad for delete using (user_id = auth.uid());
create policy reactions_write on reactions for insert with check (is_contributor() and user_id = auth.uid());
create policy reactions_delete on reactions for delete using (user_id = auth.uid());
create policy price_votes_write on price_votes for all using (user_id = auth.uid()) with check (is_contributor() and user_id = auth.uid());

-- ventures and sales: the poster or squad only
create policy ventures_write on ventures for all
  using (on_squad_or_owner(post_id) and is_contributor())
  with check (on_squad_or_owner(post_id) and is_contributor() and owner = auth.uid());
create policy sales_read on sales for select using (on_squad_or_owner(post_id));
create policy sales_write on sales for insert with check (on_squad_or_owner(post_id) and is_contributor() and user_id = auth.uid());

-- journey: private to poster and squad
create policy journey_read on journey for select using (on_squad_or_owner(post_id));
create policy journey_write on journey for all
  using (on_squad_or_owner(post_id) and is_contributor())
  with check (on_squad_or_owner(post_id) and is_contributor() and user_id = auth.uid());

-- outcomes: private to poster and squad
create policy outcomes_read on outcomes for select using (on_squad_or_owner(post_id));
create policy outcomes_write on outcomes for insert with check (on_squad_or_owner(post_id) and user_id = auth.uid());

-- mentors: anyone contributing can apply; only an admin verifies
create policy mentors_insert on mentors for insert with check (is_contributor() and user_id = auth.uid() and verified = false and verified_by is null);
create policy mentors_update_self on mentors for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and verified = (select m.verified from mentors m where m.user_id = auth.uid()));
create policy mentors_admin on mentors for all using (is_admin()) with check (is_admin());

-- reports: write only, admins read
create policy reports_insert on reports for insert with check (user_id = auth.uid());
create policy reports_admin_read on reports for select using (is_admin());

-- runs, events, wa_contacts: no policies = service role only (the server)
create policy runs_read on runs for select using (post_id is not null and on_squad_or_owner(post_id));
