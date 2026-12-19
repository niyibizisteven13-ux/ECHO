# Login

Echo signs people in with a **6-digit email code**. No password, no phone number. Free.
Until the two keys below are set, the app works exactly as before: the account lives on the phone and `/login` says "Login opens soon".

## How it works
1. `/login`: type email, tap Send code.
2. Type the 6 digits. It signs in by itself.
3. New person goes to `/join` (name, topics). Returning person goes to `/you`.
4. The profile is saved to the account (`profiles` table). Roles in the bio never give write access; `verified` and `role` can only be changed by an admin on the server.

Code: `app/src/auth` (client, session, profile, email checks), `app/src/app/login/page.tsx`.

## Hosted Supabase (for real users) — owner's choice
1. Create a project at supabase.com (free plan is enough to start).
2. SQL editor: run `supabase/migrations/0001_init.sql`, `0002_accounts.sql`, `0003_grants.sql` in order.
3. Authentication → Providers → Email: on. Turn off phone.
4. Authentication → Email templates → "Magic link" and "Confirm signup": put the code in the body, for example
   `<h2>Your Echo code</h2><p style="font-size:32px;letter-spacing:6px">{{ .Token }}</p><p>It ends in 10 minutes. If you did not ask, ignore this email.</p>`
5. Authentication → SMTP: connect a transactional email provider (the built-in sender is only for testing, a few emails an hour).
6. Project settings → API: copy the **Project URL** and the **anon public** key into the host's environment:
   `NEXT_PUBLIC_SUPABASE_URL=...` and `NEXT_PUBLIC_SUPABASE_ANON_KEY=...` Then rebuild.
   Never put the service_role key in the app.

## On this computer (Ubuntu, no Docker)
Postgres 16 from apt + Supabase Auth built from source + a mail catcher.
```
bash scripts/local/setup.sh     # once: installs, builds Auth, creates the database, writes app/.env.local
bash scripts/local/start.sh     # each time
cd app && npm run build && OASIS_MOCK=1 npx next start -p 3111
npm run e2e:auth                # real sign-in test: email -> code -> /join -> profile linked -> sign out
bash scripts/local/stop.sh
```
Codes arrive in `scripts/local/mail/<email>.eml` (nothing is really emailed).

Not verified locally: saving the profile to the server table. That goes through PostgREST, which hosted Supabase includes but is not available on this computer, so locally it fails quietly and the profile stays on the phone. The database rules are tested directly in Postgres and in `app/src/db/__tests__/rls.test.ts`.
