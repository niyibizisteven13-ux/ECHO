-- The WhatsApp and email bots keep their state here, so nothing is lost when the server restarts.
-- Only the server (service role) reads or writes these tables: row level security is on and there are no policies,
-- so no signed-in user can read a contact, a queued message or a relayed chat.
-- Contacts hold only a salted hash as id and the encrypted address (AES-256-GCM); never a plain number or email.

create table bot_contacts (
  id text primary key,                 -- salted hash of the phone number or email
  data jsonb not null,                 -- channels (encrypted addresses, opt-in), opted out, last inbound, last nudge
  updated_at timestamptz not null default now()
);

create table bot_queue (
  id bigint generated always as identity primary key,
  contact_id text references bot_contacts (id) on delete cascade,
  post_id text not null default '',
  action jsonb not null,               -- channel, template, vars, nudge, needsTemplate
  send_at timestamptz not null,
  done boolean not null default false,
  result jsonb,
  created_at timestamptz not null default now()
);
create index bot_queue_due on bot_queue (send_at) where not done;

create table bot_threads (
  request_id text primary key,
  solver text not null,
  helper text not null,
  open boolean not null default true,
  data jsonb not null,                 -- post, title, helper name, messages
  last_at timestamptz not null default now()
);
create index bot_threads_open on bot_threads (solver, helper) where open;

alter table bot_contacts enable row level security;
alter table bot_queue enable row level security;
alter table bot_threads enable row level security;
revoke all on bot_contacts, bot_queue, bot_threads from anon, authenticated;
