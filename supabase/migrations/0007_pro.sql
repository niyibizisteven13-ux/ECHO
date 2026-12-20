-- Pro accounts are earned (owner decision, December 2026), like Instagram's professional accounts,
-- but by work, not by asking: post problems, get proof, answer other people, solve problems.
-- Rules enforced here, not only in the app:
--   * everyone signed in may post, say me too and mark fixed, always as themselves (these stay free)
--   * nobody can make themselves Pro: only claim_pro() grants it, after the server counts the work
--   * Pro makes a member a contributor (writing tools, pro dashboard, may be asked for paid help)
--   * an admin can remove Pro
--   * comments: anyone signed in, as themselves, no phone numbers or emails

alter table profiles add column pro_since timestamptz;

-- ---------- free actions for every member ----------
drop policy posts_insert on posts;
create policy posts_insert on posts for insert with check (author = auth.uid());
drop policy posts_update on posts;
create policy posts_update on posts for update using (author = auth.uid()) with check (author = auth.uid());
drop policy posts_delete on posts;
create policy posts_delete on posts for delete using (author = auth.uid());
drop policy metoo_write on metoo;
create policy metoo_write on metoo for insert with check (user_id = auth.uid());
drop policy fixed_write on fixed;
create policy fixed_write on fixed for insert with check (user_id = auth.uid());

-- ---------- comments ----------
create table comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 300),
  created_at timestamptz not null default now(),
  constraint comments_no_contact check (
    body !~ '(\+?[0-9][0-9 ().\-]{7,}[0-9])' and body !~* '[^[:space:]@]+@[^[:space:]@]+\.[a-z]{2,}'
  )
);
create index comments_post on comments (post_id, created_at desc);
alter table comments enable row level security;
create policy comments_read on comments for select using (true);
create policy comments_insert on comments for insert with check (user_id = auth.uid());
create policy comments_delete on comments for delete using (user_id = auth.uid() or is_admin());

-- ---------- the Pro standard ----------
-- Keep these numbers in step with app/src/pro/standard.ts (PRO_BAR).
create or replace function pro_counts(uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'posts',   (select count(*) from posts where author = uid),
    'proven',  (select count(*) from posts p where p.author = uid
                 and (select count(*) from metoo m where m.post_id = p.id and m.user_id <> uid) >= 5),
    'answers', (select count(*) from comments c join posts p on p.id = c.post_id where c.user_id = uid and p.author <> uid),
    'solved',  (select count(*) from posts p where p.author = uid
                 and (p.stage >= 8 or exists (select 1 from fixed f where f.post_id = p.id and f.user_id = uid))),
    'days',    coalesce((select floor(extract(epoch from now() - created_at) / 86400)::int from profiles where id = uid), 0),
    'reports', (select count(distinct r.user_id) from reports r
                 where r.target_id = uid or r.target_id in (select id from posts where author = uid))
  )
$$;
revoke execute on function pro_counts(uuid) from public;

create or replace function pro_met(c jsonb) returns boolean
language sql immutable as $$
  select (c->>'posts')::int >= 10 and (c->>'proven')::int >= 3 and (c->>'answers')::int >= 20
     and (c->>'solved')::int >= 3 and (c->>'days')::int >= 30 and (c->>'reports')::int < 3
$$;

-- My own progress (only my own).
create or replace function pro_progress() returns jsonb
language sql stable security definer set search_path = public as $$
  select pro_counts(auth.uid()) || jsonb_build_object('met', pro_met(pro_counts(auth.uid())),
    'pro_since', (select pro_since from profiles where id = auth.uid()))
$$;

-- Becomes Pro only when the counts meet the standard. Safe to call again.
create or replace function claim_pro() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c jsonb;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  c := pro_counts(auth.uid());
  if not pro_met(c) then return c || jsonb_build_object('pro', false); end if;
  perform set_config('echo.pro_grant', 'on', true);
  update profiles
     set pro_since = coalesce(pro_since, now()),
         role = case when role = 'member' then 'contributor'::user_role else role end
   where id = auth.uid();
  perform set_config('echo.pro_grant', 'off', true);
  return c || jsonb_build_object('pro', true);
end $$;

-- Nobody sets pro_since or their role by hand; only claim_pro(), admins and the server's own jobs.
create or replace function profiles_pro_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.pro_since is distinct from old.pro_since or new.role is distinct from old.role)
     and coalesce(current_setting('echo.pro_grant', true), 'off') <> 'on'
     and not is_admin()
     and auth.uid() is not null then  -- a signed-in person; the server itself (no user) may
    raise exception 'Pro is earned: only Echo grants it';
  end if;
  return new;
end $$;
create trigger profiles_pro_guard before update on profiles for each row execute function profiles_pro_guard();

grant select, insert, delete on comments to authenticated;
grant all on comments to service_role;
grant execute on function pro_progress() to authenticated;
grant execute on function claim_pro() to authenticated;
