# Admin

Who is an admin is decided on the server, never in the code (the repository is public).

1. In the hosting settings, set `ADMIN_EMAILS` to the owner's email (comma separated for more than one), next to `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.
2. Run `supabase/migrations/0010_admin.sql`.
3. Sign in on Echo with that email's 6-digit code, then open `/admin` (Settings shows an Admin row once you are one).

`/api/admin/claim` checks the sign-in token with Supabase, and only a confirmed email on the list gets `grant_admin()`.
The admin page shows the numbers (`admin_stats`), reports (`decide_reports`), appeals (`admin_appeal`), verification
requests (`admin_verify`) and people (`admin_remove_pro`). Every function checks `is_admin()` first (tested in
`app/src/db/__tests__/admin.test.ts`).

A WhatsApp number never goes in a setting or the code: the admin adds it in the app (Settings > Reach me), where it is
encrypted like everyone's.
