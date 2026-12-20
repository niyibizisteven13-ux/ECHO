-- Safety (owner ask, December 2026): protect people from bad content and protect their ideas.
-- Rules enforced here, not only in the app:
--   * anyone signed in can report a post, comment or person, once per thing, with a reason from a fixed list
--   * when 3 different people report a post or comment it is hidden at once, until a reviewer decides
--   * only admins see reports and decide (upheld keeps it hidden, dismissed brings it back)
--   * the author of a hidden post can appeal once; an admin answers
--   * "copied my idea" must point to the reporter's own earlier post: Echo's dated record decides who was first
--   * dismissed reports never count against Pro

create type report_reason as enum ('spam', 'scam', 'hate', 'violence', 'sexual', 'private_info', 'false_info', 'copied_idea', 'other');
create type report_status as enum ('open', 'upheld', 'dismissed');

alter table reports
  add column kind text not null default 'post' check (kind in ('post', 'comment', 'person')),
  add column why report_reason not null default 'other',
  add column original_post uuid references posts (id) on delete set null,
  add column status report_status not null default 'open',
  add column decided_by uuid references profiles (id),
  add column decided_at timestamptz,
  add constraint reports_once unique (target_id, user_id),
  add constraint reports_copy_needs_original check (why <> 'copied_idea' or original_post is not null);

alter table posts add column hidden boolean not null default false;
alter table comments add column hidden boolean not null default false;

-- Hidden things: only the author and admins see them.
drop policy posts_read on posts;
create policy posts_read on posts for select using (not hidden or author = auth.uid() or is_admin());
drop policy comments_read on comments;
create policy comments_read on comments for select using (not hidden or user_id = auth.uid() or is_admin());

-- Reports: yourself only; the original for "copied my idea" must be yours and older than the copy.
drop policy reports_insert on reports;
create policy reports_insert on reports for insert with check (
  user_id = auth.uid() and status = 'open' and decided_by is null
  and (why <> 'copied_idea' or exists (
    select 1 from posts o, posts c
     where o.id = original_post and o.author = auth.uid() and c.id = target_id and o.created_at < c.created_at))
);
create policy reports_mine on reports for select using (user_id = auth.uid());
create policy reports_admin on reports for update using (is_admin()) with check (is_admin());

-- Three different people: hidden until a reviewer looks.
create or replace function reports_autohide() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(distinct user_id) into n from reports where target_id = new.target_id and status <> 'dismissed';
  if n >= 3 then
    perform set_config('echo.moderation', 'on', true);
    if new.kind = 'post' then update posts set hidden = true where id = new.target_id; end if;
    if new.kind = 'comment' then update comments set hidden = true where id = new.target_id; end if;
    perform set_config('echo.moderation', 'off', true);
  end if;
  return new;
end $$;
create trigger reports_autohide after insert on reports for each row execute function reports_autohide();

-- A reviewer decides every open report on one thing at once.
create or replace function decide_reports(target uuid, keep_hidden boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'reviewers only'; end if;
  update reports set status = case when keep_hidden then 'upheld'::report_status else 'dismissed'::report_status end,
         decided_by = auth.uid(), decided_at = now()
   where target_id = target and status = 'open';
  perform set_config('echo.moderation', 'on', true);
  update posts set hidden = keep_hidden where id = target;
  update comments set hidden = keep_hidden where id = target;
  update appeals set status = case when keep_hidden then 'refused' else 'accepted' end, decided_at = now()
   where target_id = target and status = 'open';
  perform set_config('echo.moderation', 'off', true);
end $$;

-- Authors cannot unhide their own post or comment: only the rules above and reviewers change it.
create or replace function hidden_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.hidden is distinct from old.hidden and coalesce(current_setting('echo.moderation', true), 'off') <> 'on'
     and not is_admin() and auth.uid() is not null then
    raise exception 'only a reviewer can change this';
  end if;
  return new;
end $$;
create trigger posts_hidden_guard before update on posts for each row execute function hidden_guard();
create trigger comments_hidden_guard before update on comments for each row execute function hidden_guard();

-- The review queue: most reported first.
create view review_queue with (security_invoker = true) as
  select target_id, kind, count(distinct user_id) as reporters, array_agg(distinct why) as reasons, min(created_at) as first_at
    from reports where status = 'open' group by target_id, kind
   order by count(distinct user_id) desc, min(created_at);

-- Appeals: the author, once per hidden thing.
create table appeals (
  id uuid primary key default gen_random_uuid(),
  target_id uuid not null,
  user_id uuid not null references profiles (id) on delete cascade,
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'accepted', 'refused')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (target_id, user_id)
);
alter table appeals enable row level security;
create policy appeals_mine on appeals for select using (user_id = auth.uid() or is_admin());
create policy appeals_insert on appeals for insert with check (
  user_id = auth.uid() and status = 'open' and (
    exists (select 1 from posts where id = target_id and author = auth.uid() and hidden)
    or exists (select 1 from comments where id = target_id and user_id = auth.uid() and hidden)));

-- Pro counts only reports that were not dismissed.
create or replace function pro_counts(uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'posts',   (select count(*) from posts where author = uid),
    'proven',  (select count(*) from posts p where p.author = uid
                 and (select count(*) from metoo m where m.post_id = p.id and m.user_id <> uid) >= 5),
    'answers', (select count(*) from comments c join posts p on p.id = c.post_id where c.user_id = uid and p.author <> uid and not c.hidden),
    'solved',  (select count(*) from posts p where p.author = uid
                 and (p.stage >= 8 or exists (select 1 from fixed f where f.post_id = p.id and f.user_id = uid))),
    'days',    coalesce((select floor(extract(epoch from now() - created_at) / 86400)::int from profiles where id = uid), 0),
    'reports', (select count(distinct r.user_id) from reports r
                 where r.status <> 'dismissed' and (r.target_id = uid or r.target_id in (select id from posts where author = uid)))
  )
$$;
revoke execute on function pro_counts(uuid) from public;

grant select, insert on appeals to authenticated;
grant select on review_queue to authenticated;
grant execute on function decide_reports(uuid, boolean) to authenticated;
