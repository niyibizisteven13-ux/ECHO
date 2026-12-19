# Automation

One event bus, three doors (WhatsApp, email, Echo app) plus the Claude Code plugin.

| Event | Trigger | Automatic action | Channel |
| --- | --- | --- | --- |
| Problem sent | WhatsApp message or Echo post | Oasis builds the plan | WhatsApp reply, in-app card |
| Plan accepted | Tap Start | Prefill the 5-person test message as a click-to-chat link; remind in 24 hours | WhatsApp |
| No replies | 24 hours | Offer a second group message | WhatsApp template |
| 3 of 5 YES | Count reached | Draft order page and catalog text; email the Problem Package | Email, in-app |
| 0-2 YES | Count reached | Rethink or pivot with 3 interview questions | WhatsApp |
| First sale logged | Sale entered | Ask each customer: what should we fix? | WhatsApp template |
| Stuck twice | Two skips | Hand the package to a verified mentor | Email to mentor |
| Weekly | Monday | Sales, money left, one action | WhatsApp, email |

Rules: see CLAUDE.md hard rules. Quiet hours 20:00-07:00 Africa/Kigali. Store only a hashed id for a phone number.

## Built (milestone 3)

Code: `app/src/automation/` (policy, templates, rules, channels, store, crypto, runtime). Routes: `/api/whatsapp/webhook` (Meta verify + signed POST, STOP, first message becomes a plan) and `/api/cron/tick` (Bearer `CRON_SECRET`).

- Dry-run: with no channel credentials nothing leaves the server.
- Quiet hours 20:00-07:00 Africa/Kigali (checked when planned and again when sent), one nudge a day, 24-hour WhatsApp window then approved templates named `echo_<template>`, STOP honoured even for already queued messages.
- Phone numbers: salted hash as the id, number kept AES-256-GCM encrypted only because WhatsApp needs it to reply.
- The store is in memory. Production needs a Supabase-backed `Store` (next milestone).

Env: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `PHONE_SALT`, `ECHO_DATA_KEY` (64 hex), `RESEND_API_KEY`, `EMAIL_FROM`, `TELEGRAM_BOT_TOKEN`, `CRON_SECRET`.

## Plugin

`plugin/echo/` with `.claude-plugin/marketplace.json` at the root. Install: `/plugin marketplace add niyibizisteven13-ux/echo` then `/plugin install echo@echo`.


## In the app (practice mode)
- `app/src/automation/outbox.ts` turns a new post and each Solve tap into events (`postEvents`, `solveEvents`), then plans the messages with `planActions` and `render`, exactly as the server would.
- They are kept on the phone (`echo:outbox`) and shown behind the Oasis button under "Will send": channel, time (Kigali, moved out of 20:00-07:00), full text with "Reply STOP to end.", and whether an approved WhatsApp template is needed.
- Nothing is sent from the app. Real sending stays on the server and needs the owner's go-ahead.
