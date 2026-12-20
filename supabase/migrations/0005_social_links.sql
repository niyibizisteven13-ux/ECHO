-- Links from other apps in the feed (contributor pro dashboard).
-- A post can carry a YouTube, TikTok, Instagram, Facebook, X or Threads link. The app shows it in that
-- platform's own player, built from src_id; the link itself is only for "Open on ...".
-- Only contributors can write posts (posts_insert in 0001_init.sql); that rule is unchanged.

alter table posts drop constraint if exists posts_src_kind_check;
alter table posts add constraint posts_src_kind_check
  check (src_kind in ('youtube', 'instagram', 'tiktok', 'facebook', 'x', 'threads', 'web'));

alter table posts add column if not exists src_id text
  check (src_id is null or src_id ~ '^[A-Za-z0-9_-]{1,64}$');

-- The link must be https on that platform's own address.
alter table posts add constraint posts_src_host_check check (
  src_url is null or src_kind is null or src_kind = 'web' or (
    (src_kind = 'youtube' and src_url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be)/') or
    (src_kind = 'tiktok' and src_url ~ '^https://(www\.)?tiktok\.com/') or
    (src_kind = 'instagram' and src_url ~ '^https://(www\.)?instagram\.com/') or
    (src_kind = 'facebook' and src_url ~ '^https://((www|m)\.)?(facebook\.com|fb\.watch)/') or
    (src_kind = 'x' and src_url ~ '^https://(www\.)?(x\.com|twitter\.com)/') or
    (src_kind = 'threads' and src_url ~ '^https://(www\.)?threads\.(com|net)/')
  )
);

-- An embed needs its id.
alter table posts add constraint posts_src_id_needed check (
  src_kind is null or src_kind = 'web' or src_id is not null
);
