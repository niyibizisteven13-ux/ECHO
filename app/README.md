# Echo app

Next.js (TypeScript) app. Milestone 1 contains:

- `src/brain/`: the Oasis plan builder. Problem model, mission plan, starter plan, safe cleaning of AI output, with a mock-able model interface.
- `../supabase/migrations/0001_init.sql`: full schema with access rules (Contributors only write; nobody promotes themselves; mentor verification is admin-only; journey data is private to the poster and squad; no payments; no phone numbers).
- `src/db/__tests__/rls.test.ts`: runs the migration in an in-memory Postgres and tests those rules.

```
npm install
npm test         # 21 tests
npm run typecheck
npm run dev
```

## Run against Supabase
1. Create a Supabase project. Run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill the keys.
3. Sign up a user, then run `supabase/seed.sql` to make them a contributor and add sample problems.

Not verified yet: the schema has been tested only in an in-memory Postgres, not on a real Supabase project.
