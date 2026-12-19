# Paid help

A solver can pay a contributor (helper) for help with a problem. Echo takes the money, keeps a fee, and pays the helper when the solver confirms the work. **Practice mode now: no money and no messages move** until the owner connects the accounts below.

## The flow (one thing per screen)
1. Post: Echo asks once, "Get replies": a WhatsApp number or email, with consent. Only Echo's bot uses it.
2. Solve → **Pay a helper** → pick a helper (verified first, blue badge) → write the ask (Oasis fills a first line).
3. Helper gets it (desk, WhatsApp or email) → sets a price (RWF 500–500,000). Sees "You get 90%".
4. Solver sees **Pay RWF X** → pays → Echo holds it.
5. Helper does the work → **Mark done**.
6. Solver → **Confirm** (helper's payout becomes due) or **Problem: refund**.
7. Chat under every step. The bot passes messages both ways by app, WhatsApp or email. Phone numbers and emails are blocked in the chat (in the app and in the database), so people deal through Echo.

## Money
| | |
|---|---|
| Fee | 10% (`app/src/help/money.ts` and `supabase/migrations/0004_paid_help.sql`). Owner's call. |
| Helper gets | price − fee, paid after the solver confirms |
| Who marks paid | only the server, after the payment company confirms (tested: a tap cannot) |
| Refund | before confirm, after review |

## What the owner must choose and connect (nothing is live until then)
1. **Payment company.** Holding other people's money needs a licensed provider. Ask a Rwanda payment aggregator that offers mobile money collection *and* payouts (MTN MoMo, Airtel Money), and ask the National Bank of Rwanda rules for holding funds for others. Compare fees: they come out of Echo's 10%.
2. **WhatsApp Business Platform** (Meta): business number, approved message templates for `help_*` (see `app/src/automation/templates.ts`), webhook at `/api/whatsapp/webhook`.
3. **Email provider** with inbound email: replies to `help+<id>@your-domain` are posted to `/api/inbound/email` with header `x-echo-inbound-secret`.
4. **Domain**, with `contributors.` pointing at the same app (it opens the helper desk).
5. Server secrets (never in the app): `PHONE_SALT`, `ECHO_DATA_KEY` (64 hex), `WHATSAPP_*`, `RESEND_API_KEY`, `EMAIL_FROM`, `INBOUND_EMAIL_SECRET`, and the payment company's keys.

Before the first real payment or message, stop and check with the owner.

## Code
- `app/src/help`: money, flow (steps and who may do them), events (which bot message each step sends), relay (reply addresses, email cleanup, WhatsApp routing), inbound (server relay), store (on the phone for now, practice payment, sample helpers).
- Database: `supabase/migrations/0004_paid_help.sql`, tested in `app/src/db/__tests__/help.rls.test.ts`.
- Browser test: `app/e2e/help_flow.mjs` (part of `npm run e2e`).

## Not done yet
- Requests live on the phone; moving them to the database comes with the rest of the data move.
- No real payment company code (it depends on which one the owner picks).
- Helper verification is by an admin on the server; there is no admin screen yet.
