# Echo app

Next.js (TypeScript) app. Milestones 1 and 2:

- `src/brain/`: the Oasis plan builder. Problem model, mission plan, starter plan, safe cleaning of AI output, with a mock-able model interface.
- `../supabase/migrations/0001_init.sql`: full schema with access rules (Contributors only write; nobody promotes themselves; mentor verification is admin-only; journey data is private to the poster and squad; no payments; no phone numbers).
- `src/db/__tests__/rls.test.ts`: runs the migration in an in-memory Postgres and tests those rules.

- `src/solve/`: the Solve path. `engine.ts` is a pure, tested state machine. `one.ts` turns each step into one screen (icon, 4-word title, one action prepared by Oasis, tap what happened). `OneThing.tsx` draws it.
- `src/app/api/oasis/plan/route.ts`: builds the Oasis plan. Uses Claude when `ANTHROPIC_API_KEY` is set and `OASIS_MOCK` is not `1`; otherwise returns the starter plan.
- `src/brain/index.ts` (milestone 3): the Oasis brain used by every door. `triage.ts` (blocks phone numbers, points emergencies to 112, picks the path: Sell, Fix together, Connect), `oasis.ts` (plan builder), `coach.ts` (coach for each mission: rules in mock mode, Claude when a key is set), `safe.ts` (plain text, https links only, phone stripping), `claude.ts` (the real model).
- API: `POST /api/oasis/triage`, `POST /api/oasis/plan`, `POST /api/oasis/coach` (`{ problem, context }`). All three run without a key (`OASIS_MOCK=1` or no `ANTHROPIC_API_KEY`) using the rule-based answers.
- `src/ui/Reel.tsx`: the full-screen reel. `src/lib/report.ts`: post a problem in one sentence (topic picked by Oasis).
- `e2e/one_flow.mjs` (`npm run e2e`): browser test at phone size: post, see it full screen, me too, then the whole Solve path.

For now progress and problems are saved in the browser (localStorage). Supabase wiring comes in milestone 3/4.

```
npm install
npm test         # 110 tests
npm run a11y     # accessibility scan (needs the app running on port 3111)
npm run typecheck
npm run dev
```

## Run against Supabase
1. Create a Supabase project. Run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill the keys.
3. Sign up a user, then run `supabase/seed.sql` to make them a contributor and add sample problems.

Not verified yet: the schema has been tested only in an in-memory Postgres, not on a real Supabase project.
