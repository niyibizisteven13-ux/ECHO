-- Accounts v2: who someone is (person, journalist, researcher, organization, local leader, business, helper).
-- Rules enforced here:
--   * the account kind says who you are and what tools you get; it never gives write access
--     (writing still needs an invited Contributor role, see 0001)
--   * nobody verifies themselves; only an admin sets verified
--   * changing your kind or organization removes verification (no borrowing a verified name)
--   * only verified organizations, leaders and businesses can say "we're on it" publicly
--   * no phone numbers in profile fields

create type account_kind as enum ('person', 'journalist', 'researcher', 'organization', 'leader', 'business', 'helper');

alter table profiles
  add column kind account_kind not null default 'person',
  add column org_name text not null default '' check (char_length(org_name) <= 80),
  add column area text not null default '' check (char_length(area) <= 60),
  add column topics text[] not null default '{}' check (cardinality(topics) <= 8),
  add column verified boolean not null default false,
  add column verified_by uuid references profiles (id),
  add column verified_at timestamptz;

-- No phone numbers in public profile fields (7+ digits in a row, spaces and dashes allowed).
alter table profiles add constraint profiles_no_phone check (
  (display_name || ' ' || org_name || ' ' || area) !~ '(\+?[0-9][0-9 \-]{7,}[0-9])'
);

create or replace function my_profile_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select verified from profiles where id = auth.uid()), false)
$$;

create or replace function my_kind() returns account_kind
language sql stable security definer set search_path = public as $$
  select coalesce((select kind from profiles where id = auth.uid()), 'person'::account_kind)
$$;

-- Changing who you are drops verification, unless an admin does it.
create or replace function profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() and auth.uid() is not null
     and (new.kind is distinct from old.kind or new.org_name is distinct from old.org_name) then
    new.verified := false; new.verified_by := null; new.verified_at := null;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on profiles for each row execute function profiles_guard();

-- Self edits: same role, and verified can only stay as it is or go to false.
drop policy profiles_update_self on profiles;
create policy profiles_update_self on profiles for update using (id = auth.uid())
  with check (
    id = auth.uid() and role = current_role_name()
    and (verified = false or verified = my_profile_verified())
    and (verified_by is null or verified = my_profile_verified())
  );

-- Asking to be verified (journalist card, organization letter...). Documents stay private.
create table verify_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  kind account_kind not null,
  evidence_url text check (evidence_url is null or evidence_url ~ '^https://'),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table verify_requests enable row level security;
create policy verify_insert on verify_requests for insert with check (user_id = auth.uid() and status = 'pending');
create policy verify_read_own on verify_requests for select using (user_id = auth.uid() or is_admin());
create policy verify_admin on verify_requests for all using (is_admin()) with check (is_admin());

-- "We're on it": a verified organization, leader or business takes on a problem. Public.
create table adoptions (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  note text not null default '' check (char_length(note) <= 140),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table adoptions enable row level security;
create policy adoptions_read on adoptions for select using (true);
create policy adoptions_insert on adoptions for insert with check (
  user_id = auth.uid() and my_profile_verified() and my_kind() in ('organization', 'leader', 'business')
);
create policy adoptions_delete on adoptions for delete using (user_id = auth.uid());
