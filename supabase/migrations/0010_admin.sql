-- Admin dashboard (owner ask, Dec 2026).
--   * who is an admin is set by the server only: grant_admin(email) runs with the service role, for an email in the
--     server's ADMIN_EMAILS setting that has been confirmed by a sign-in code. No email or number is written here.
--   * admins see the numbers (admin_stats), decide reports (decide_reports, 0008), answer appeals,
--     verify organizations and remove Pro. Every admin step is a function that checks is_admin() first.
--   * profile photo and banner: https links only (pictures stay on the phone until storage is connected).

alter table profiles
  add column photo_url text check (photo_url is null or photo_url ~ '^https://'),
  add column banner_url text check (banner_url is null or banner_url ~ '^https://');

-- Server only: make the owner of a confirmed email an admin. Returns false when no such confirmed account exists.
create or replace function grant_admin(addr text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(trim(addr)) and email_confirmed_at is not null;
  if uid is null then return false; end if;
  update profiles set role = 'admin' where id = uid;
  return found;
end $$;
revoke all on function grant_admin(text) from public;
grant execute on function grant_admin(text) to service_role;

-- The numbers on the admin home.
create or replace function admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admins only'; end if;
  return jsonb_build_object(
    'people', (select count(*) from profiles),
    'new_week', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'pros', (select count(*) from profiles where pro_since is not null),
    'posts', (select count(*) from posts),
    'hidden', (select count(*) from posts where hidden),
    'reports', (select count(distinct target_id) from reports where status = 'open'),
    'appeals', (select count(*) from appeals where status = 'open'),
    'verify', (select count(*) from verify_requests where status = 'pending'));
end $$;

-- Verify an organization, leader, business, journalist or researcher, or say no.
create or replace function admin_verify(req uuid, approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare who uuid;
begin
  if not is_admin() then raise exception 'admins only'; end if;
  update verify_requests set status = case when approve then 'approved' else 'rejected' end
   where id = req and status = 'pending' returning user_id into who;
  if who is null then raise exception 'no open request'; end if;
  if approve then update profiles set verified = true, verified_by = auth.uid(), verified_at = now() where id = who; end if;
end $$;

-- Answer an appeal: accepted brings the post or comment back (same as dismissing its reports).
create or replace function admin_appeal(appeal uuid, accept boolean) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if not is_admin() then raise exception 'admins only'; end if;
  update appeals set status = case when accept then 'accepted' else 'refused' end, decided_at = now()
   where id = appeal and status = 'open' returning target_id into t;
  if t is null then raise exception 'no open appeal'; end if;
  if accept then perform decide_reports(t, false); end if;
end $$;

-- Take Pro away (an admin keeps their own role).
create or replace function admin_remove_pro(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admins only'; end if;
  update profiles set pro_since = null, role = case when role = 'admin' then role else 'member'::user_role end where id = uid;
end $$;

revoke all on function admin_stats(), admin_verify(uuid, boolean), admin_appeal(uuid, boolean), admin_remove_pro(uuid) from public;
grant execute on function admin_stats(), admin_verify(uuid, boolean), admin_appeal(uuid, boolean), admin_remove_pro(uuid) to authenticated;
