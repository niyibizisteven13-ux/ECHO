# WhatsApp and email bots (Oasis)

The bots are built and tested. They send for real as soon as the keys below are set on the server.
Until then every send is a dry run: nothing leaves the server. **Owner's call before going live.**

## What the bots do
- **WhatsApp** (`/api/whatsapp/webhook`, official WhatsApp Business Platform only):
  - First message from a new number: Oasis reads it as a problem, builds the plan and replies with the first step.
  - After that: Oasis answers every message like in the app (questions, "3 said yes", "sold 2 at 500", what next) and links back into Echo over https.
  - In an open paid-help chat, replies are passed to the other person; numbers are never shown.
  - STOP ends everything at once.
- **Email**:
  - Write to `oasis@<domain>`: Oasis answers by email (writing in is the opt-in for answers).
  - Replies to `help+<id>@<domain>` join that paid-help chat.
  - Every email has a one-click unsubscribe link (`/api/unsubscribe`, signed per person) and a `List-Unsubscribe` header.
- Rules everywhere: opt-in only, never anyone's contacts, no messages 20:00-07:00 Kigali (held until 07:00), at most one nudge a day, WhatsApp templates outside the 24-hour window, "Reply STOP to end".
- Storage: contacts (salted hash id, address encrypted with AES-256-GCM), queued messages and relayed chats are in Postgres (`supabase/migrations/0006_bot_store.sql`). No signed-in user can read them (tested).

## Keys to set (server only, never in the app)
| Key | What it is |
|---|---|
| `NEXT_PUBLIC_MAIN_URL` | Echo's https address, used for links and unsubscribe |
| `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database for the bots (run migration 0006 first) |
| `PHONE_SALT` | Long random text for the hashes |
| `ECHO_DATA_KEY` | 64 hex characters (32 bytes) for encryption: `openssl rand -hex 32` |
| `ANTHROPIC_API_KEY` | Oasis on Claude (`OASIS_AGENT_MODEL` to change the model). Without it Oasis uses its built-in rules |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | From Meta WhatsApp Business (Cloud API) |
| `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | Webhook signature check and verification |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email (Resend). `EMAIL_FROM` like `Oasis <oasis@your-domain>` |
| `INBOUND_EMAIL_SECRET` | Shared secret the inbound email webhook sends in `x-echo-inbound-secret` |
| `CRON_SECRET` | Lets a scheduler call `/api/cron/tick` every 5 minutes to send held messages |

## Go-live steps (owner)
1. Meta Business: verify the business, add a phone number, create the templates named `echo_<template>` for messages outside 24 hours.
2. Point the WhatsApp webhook to `https://<domain>/api/whatsapp/webhook`.
3. Email provider: verify the domain, route inbound mail for `oasis@` and `help+*@` to `https://<domain>/api/inbound/email`.
4. Run migration 0006 on Supabase, set the keys above, schedule `/api/cron/tick`.
5. Send one test from your own number and email first.

Not verified here: real sends (no accounts or keys in this environment). Tested with dry runs and a fake provider.

## Echo's bot reaches out (Dec 2026)
People never message each other directly; Echo's bot does it for them.
- **Sign up** asks for a WhatsApp number or email (required, no Skip). It is the opt-in. If one was given when posting, it is not asked again. Settings > Replies > Change opens `/join?reach`.
- **Me too**: 2 hours later the bot asks "How much does it affect you? Reply 1 to 5. Want to back a fix? Reply INVEST." Once per post, counts as the day's one nudge (`metoo.added`, `metoo_checkin`).
- **Invest**: the offer goes to the founder through the bot at once (`invest.offer`); 3 days later the bot asks the backer "Did the founder answer? YES, NO or HELP" (`invest.check`).
- **Short replies** ("4", "INVEST", "YES", "NO", "HELP") to the bot's last question get a quick answer without AI for 3 days (`app/src/automation/replies.ts`); anything else goes to Oasis.
- Practice today: the app plans these in the Oasis "Will send" list. On the server they need posts in the database so the founder's contact is known; then the app sends the events instead of keeping them on the phone.
