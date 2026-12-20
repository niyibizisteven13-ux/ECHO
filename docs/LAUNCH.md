# Launch checklist

What must be true before Echo goes live for real people. Ticked items are done in code. The rest need the owner (accounts, keys, legal), and nothing real is sent or charged until they're done.

Check what is connected at any time: open `/api/health`. It answers yes or no for each service and never shows a secret.

## Done in the app
- [x] Security headers on every page: HTTPS only, no framing by other sites, no type guessing, no camera, microphone or location access (`app/next.config.ts`).
- [x] Abuse limits on the public API: Oasis 20 a minute per address; link previews, comments and the connector 60 a minute; bodies up to 64 KB (`app/src/server/limit.ts`, run in `src/proxy.ts`). Signed endpoints (WhatsApp, email, cron, unsubscribe) are gated by their signatures.
- [x] Search engines may read public posts, never the API, chats, drafts or private pages (`app/src/app/robots.ts`).
- [x] Every screen tested at 9 sizes (`npm run devices`), accessibility at 0 problems (`npm run a11y`), all flows (`npm run e2e`), no hydration errors.
- [x] Practice mode: no money moves and no messages are sent.

## Needs the owner
- [ ] **Domain**, plus `NEXT_PUBLIC_MAIN_URL` set to it.
- [ ] **Database:** a Supabase project in a region allowed by Rwanda's data law (see below). Run `supabase/migrations`, then set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Posts, me too and Solve progress then move from the phone to the database (next build step).
- [ ] **Privacy keys:** `PHONE_SALT` and `ECHO_DATA_KEY`, each 32 random bytes, kept only on the server. If they're lost, saved WhatsApp numbers can't be read again.
- [ ] **Oasis:** `ANTHROPIC_API_KEY`, and remove `OASIS_MOCK`. Set a monthly spending limit in the Anthropic console.
- [ ] **WhatsApp:** a Business Platform account with approved templates, then `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET` and `WHATSAPP_VERIFY_TOKEN`. Point the webhook at `/api/whatsapp/webhook`.
- [ ] **Email:** a transactional provider (`RESEND_API_KEY`, `EMAIL_FROM`), plus inbound replies with `INBOUND_EMAIL_SECRET`.
- [ ] **Scheduler:** call `/api/cron/tick` every 5 minutes with `Authorization: Bearer $CRON_SECRET`.
- [ ] **Payments:** a licensed payment company. Paid help stays in practice mode until then.
- [ ] **Uptime alert** on `/api/health`, for example a free monitor that emails the owner.

## Legal (confirm with a lawyer)
- [ ] Register Echo as a data controller with the National Cyber Security Authority (Law 058/2021).
- [ ] Keep personal data in Rwanda, or get NCSA authorisation to store it abroad.
- [ ] Have a breach plan: tell NCSA within 48 hours.
- [ ] Publish a privacy notice and terms in English, Kinyarwanda and French.

## Known limits
- Abuse counters live in one server's memory. With more than one server, move them to Postgres or Redis.
- Speed has been measured on a laptop, not on a low-cost Android phone over MTN or Airtel data. Test on a real phone before launch.
