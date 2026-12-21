-- The owner's account (owner ask, 21 Dec 2026): the admin who runs Tornship shows the blue verified badge and Pro.
--   * still only the server makes an admin: grant_admin(email) with the service role, for an email in ADMIN_EMAILS
--     confirmed by a sign-in code. No email or number is written here.
--   * an admin is verified (Tornship itself checked who they are) and has Pro from the day they became admin.
--   * everyone else still earns Pro through claim_pro() (0007_pro.sql) and is verified only by an admin.

create or replace function grant_admin(addr text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(trim(addr)) and email_confirmed_at is not null;
  if uid is null then return false; end if;
  update profiles set role = 'admin',
         verified = true, verified_at = coalesce(verified_at, now()),
         pro_since = coalesce(pro_since, now())
   where id = uid;
  return found;
end $$;
revoke all on function grant_admin(text) from public;
grant execute on function grant_admin(text) to service_role;
