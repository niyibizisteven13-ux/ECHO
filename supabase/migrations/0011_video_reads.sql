-- Oasis's reading of a public video link (owner ask, Dec 2026). Done on the server the moment the link is posted,
-- kept here and shared by every post of the same video, so a video is read and researched once (YouTube quota and
-- Claude cost are spent once) and every phone sees the same answer.
-- Only public facts: the platform's title, channel, numbers, Oasis's summary and https sources. Never who posted it.
-- Anyone may read a finished reading; only the server (service role) writes.

create table video_reads (
  video text primary key
    check (video ~ '^(youtube|tiktok|instagram|facebook|x|threads):[A-Za-z0-9_.@-]{1,80}$'),
  url text not null check (url ~ '^https://[^\s]+$' and length(url) <= 400),
  facts jsonb not null,                  -- platform, title, channel, description, numbers (no comment texts)
  read jsonb not null,                   -- summary, problem, who, viewers, signals, research, to check, sources
  ai boolean not null default false,     -- false: rules only (no AI key, or the AI failed)
  read_at timestamptz not null default now(),
  tries int not null default 1 check (tries > 0)
);
create index video_reads_age on video_reads (read_at);

alter table video_reads enable row level security;
revoke all on video_reads from anon, authenticated;
grant select on video_reads to anon, authenticated;
create policy video_reads_public on video_reads for select using (true);
