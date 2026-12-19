# How we build Echo to a world-class standard

Short version: the app works today as a prototype on one phone. To make it a real product at the level
Meta, Google or Apple ship, we need real accounts and data, a safe launch, WhatsApp, and a quality bar that
is checked by machines on every change.

## The quality bar (measured, not felt)

| Area | Target | How we check |
|---|---|---|
| Speed | Opens in under 2 s on a cheap Android on 3G; under 200 KB of JavaScript per screen | Lighthouse in CI, real-phone tests |
| Accessibility | WCAG 2.2 AA, 44 px taps, screen readers | `npm run a11y` (0 problems) on every change |
| Design | Black and white, line icons, green only for Solve, blue only for links | token tests + no-emoji check |
| Languages | Kinyarwanda, English, French | every word in translation files |
| Reliability | 99.9% up, no lost posts, works on bad network (offline-first PWA) | uptime monitor, error tracking |
| Safety | Report button, review queue, verified organizations, rate limits, no phone numbers | database rule tests, moderation dashboard |
| Privacy | Phone numbers never stored, photos without location, delete my data | tests + privacy notice |
| Learning | Know if Echo works: minutes to first conversation, days to first sale or fix | privacy-safe analytics |

## How we work (every change)

1. One small milestone per pull request.
2. CI (`.github/workflows/ci.yml`) runs types, lint, unit and database tests, build, accessibility and the end-to-end flow. Red means it does not merge.
3. A preview link for each pull request, so you can try it on your phone before it goes live.
4. Big changes ship behind a switch to a few people first.

## Build steps

1. **Real accounts and data (1 to 2 weeks).** Supabase: sign-in, the Postgres rules already written and tested (`supabase/migrations`), photo storage (location stripped again on the server). Move posts, me-too, proof, Solve progress and the outbox from the phone to the database, with sync.
2. **Launch safely (1 week).** Hosting and domain, real Claude key with a spending cap and rate limit, report button and an admin page to review reports and verify organizations, privacy notice and consent.
3. **WhatsApp (1 to 2 weeks).** Official Business Platform, opt-in, approved templates, the worker that sends what Oasis plans (rules already built and tested). Needs your approval before anything is sent.
4. **Rwanda-ready (1 to 2 weeks).** Kinyarwanda and French, offline mode, speed work for cheap phones and slow networks.
5. **Pilots and learning (ongoing).** One campus, one market, one newsroom. Measure, fix, repeat.

## Decisions only you can make

- Sign-in: DECIDED for now, email code (free). Built and tested (docs/LOGIN.md). Google can be added later.
- Paid help: DECIDED, allowed. Solver pays Echo, Echo keeps 10%, helper paid after the solver confirms. Built in practice mode (docs/PAID_HELP.md). Still to choose: payment company, final fee, WhatsApp and email accounts, domain.
- Hosting and a monthly budget (Vercel + Supabase have free tiers to start).
- The domain name.
- A WhatsApp Business account for Echo.
- Who checks and verifies journalists and organizations.
