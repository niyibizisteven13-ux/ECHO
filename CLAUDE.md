# Echo: instructions for Claude Code

## What we are building
Echo: a problem-solving app for Rwanda. Person sends a problem (Echo app or WhatsApp). Oasis builds a plan (who has it, cheapest fix, name, price guess, a 5-person test message, first week). Then a coach loop: do this -> "what happened?" -> next action. Goal: first conversation in minutes, first sale or fixed problem in days. Make it extraordinary: fast, simple, few words, beautiful, trustworthy.

## The prototype
`prototype/echo-prototype.html` is the full working UX (single file, vanilla JS). It is the design reference: scenes, copy, coach loop, Oasis plan, mentors, money guide. Port its behaviour faithfully; do not redesign what works. Do not edit it except to fix bugs.

## Path
Internal stages: Need, Problem, Idea, Ask, Build, Test, Price, Sell, Earn, Improve, Grow. The user sees about 12 short missions, not 11 stages. Three paths: Sell, Fix together, Connect.

## Hard rules
- Money (owner decision, Dec 2026): only for paid help. A solver pays Echo, Echo keeps a fee (10%, `app/src/help/money.ts` and `0004_paid_help.sql`), and the helper is paid when the solver confirms the work. Money moves only through a licensed payment company; "paid", refunds and payouts are written by the server after the company confirms, never by a tap. Practice mode (no money moves) until the owner connects one. Posting, me too and the Solve path stay free. Solutions still earn money for the person through their own mobile money or bank.
- Only invited Contributors can write. Enforce on the server, not only in the UI. One exception: members may open a paid-help request to a contributor and chat inside their own requests (`0004_paid_help.sql`).
- Phone numbers: only the person's own WhatsApp number, given with consent for Echo's bot (`app/src/lib/contact.ts`). On the server it is encrypted (AES-256-GCM), found by a salted hash, in `contact_points`, which no user can read. Never shown to anyone: the bot passes messages. Block phone numbers and emails everywhere else (posts, chat, AI input); the database checks chat too.
- AI output is plain text. Link only https. Every AI answer says it can be wrong and shows sources.
- Private data never goes into web-search queries. Send only public title, category and place.
- WhatsApp: official Business Platform only, opt-in first, 24-hour window then approved templates, no messages 20:00-07:00 Africa/Kigali, max one nudge a day, always "Reply STOP to end". Echo never messages a person's contacts: it only messages people who gave their own number or email and agreed.
- Email: transactional provider, unsubscribe link.
- Guarantee percentages and lender facts in the money guide are dated; show the date and say confirm with the office.

## Design standard
- Shape of the app: viewing is like Instagram (Home = stories for my projects on top, then a feed of post cards: picture, Me too / Proof / Share / Save, words, Solve). Posting is like an Instagram post (`/new`, `app/src/compose`): Select (full-screen gallery: pick or take a photo, or a Text card), Edit (filter, crop, light; photos only), Share (caption, location, topic picked by Oasis and changeable, Share). Back works at every step, including the phone's back button, and the post is kept as a draft on the phone (`app/src/lib/draft.ts`). Photos are redrawn on a canvas (shrinks them, removes EXIF/GPS) and kept on the phone. Tabs: Home, Discover, + (post), Solve, You.
- Colour: black and white only. Green (`--color-solve`) only for Solve (Solve button, Solve action, progress rings); blue (`--color-link`) only for links and "verified". Tested in `tokens.test.ts`.
- Icons, not emoji: data may name things with an emoji, but screens draw one-colour line icons through `app/src/ui/Glyph.tsx` (`<Glyph e="…" />`, `<Em>{text}</Em>`). `npm run a11y` fails if a colour emoji is visible. Few words, more icons.
- Logos: Echo has its own mark (`app/src/ui/EchoMark.tsx`, owner's design, Dec 20 2026): a white thinking speech bubble with a hand, face cut out, on a three-colour gradient square (indigo #3B42D6, magenta violet #9E3B96, amber coral #F29F58). The three brand colours (`--brand-1..3` in tokens.css) are for logos only, never UI (tested). App icons in `app/public/icons` are drawn from the same SVG. Anything made by AI shows the Oasis logo (owner's design: open square frame, circle, two interlocking arches inside it; `app/src/solve/OasisMark.tsx`), never a generic AI sparkle. The Oasis button (`app/src/ui/Oasis.tsx`) has no ring or background, can be dragged anywhere (it snaps to a side and remembers), and opens Oasis: what it will send, then a composer like Claude's (one box, send arrow, no sample prompts; `/api/oasis/ask`, rules answer without a key). While Oasis thinks it shows `OasisLoader` (`app/src/ui/OasisLoader.tsx`, owner's exact drafting animation: frame, circle, arches; size 32 inline, 64 full canvas; a muted status line fades every 2.5s). The Oasis panel is a Swiss design studio, not AI-looking: alabaster paper, charcoal ink, hairlines and a faint dot grid (`--oasis-*` tokens swap the dark tokens inside `.oa-sh`). No neon, glow, orbs or sparkles.
- Automation in the app: Solve taps and new posts become events; `app/src/automation/outbox.ts` plans the messages with the same rules as the server (quiet hours, one nudge a day, 24-hour window, STOP) and the Oasis button shows them as "Will send". Practice only: nothing is sent until the owner connects WhatsApp/email.
- Accounts (`app/src/accounts`, `/join`): one general account for everyone (name, then follow topics/area). In Edit profile a person adds roles to their bio: Journalist, Researcher, Organization, Leader, Business, Helper. Roles add tools (journalist/researcher: Story kit with numbers, cautions and a dated citation, plus CSV of public numbers; organization/leader/business: "We're on it") and never write access. Organizations show "not verified" until an admin verifies them on the server (`supabase/migrations/0002_accounts.sql`, tested in `app/src/db/__tests__/rls.test.ts`). Login: 6-digit email code (`/login`, `app/src/auth`, see docs/LOGIN.md); without the two public Supabase keys the account stays on the phone. Local stack is native Ubuntu (no Docker): `scripts/local`.
- Paid help (`app/src/help`, `/help/ask/[postId]`, `/help/[id]`, `/contributors/desk`): Solve → Pay a helper → pick (verified first) → ask → price from the helper → pay → work → confirm. One state per screen, chat under it. Sample helpers answer by themselves, labelled Sample. Bot relay: WhatsApp replies join the open chat (`/api/whatsapp/webhook`), email replies to `help+<id>@domain` (`/api/inbound/email`). Posting asks once for a WhatsApp number or email ("Get replies"). `contributors.<domain>` opens the pro dashboard (`src/proxy.ts`, `app/src/pro`): Help (helper desk), Post (link only: paste a YouTube, TikTok, Instagram, Facebook, X or Threads link, the preview shows at once, title and real video shape come from the platform's oEmbed via `/api/embed`, Oasis picks the topic, place from the profile; or "Photo or text" opens `/new`), Analyse (verdict + one line on questions people posted, shown on the post), Posts, Alerts (notifications, unread count). The verified badge (`app/src/ui/Verified.tsx`) is the same everywhere. See docs/PAID_HELP.md.
- Layout fits every screen: bottom tabs under 900px; icon rail from 900px and on short landscape screens; full sidebar from 1264px. Laptop is like Instagram on the web: sidebar fixed left, feed (as wide as the screen height allows, so a post fits) with a right column (you, top problems, helpers) from 1160px, two posts side by side from 1560px; Discover and profile grids fill the width (up to 1400px); a post opens picture left, words right. Solve and help stay one narrow column. a11y can run at any size: `A11Y_W=1280 A11Y_H=800 node e2e/a11y.mjs`.
- Tokens only: colours, type, space, radius, motion and layers come from `app/src/ui/tokens.css`. No raw hex or px values for these in components.
- WCAG 2.1/2.2 AA: text contrast 4.5:1 (tested in `app/src/ui/__tests__/tokens.test.ts`), every tap target at least 44px, keyboard reachable, screen-reader names match visible text.
- One thing per screen: Oasis does the work (plans, writes messages, prices, counts, decides); the person taps one button, then taps what happened. Big icon, title of 4 words or fewer (tested in `app/src/solve/__tests__/one.test.ts`), no "I did it" or "What happened?" screens. What Oasis did shows as small ticks; details open only on tap.
- Before shipping UI: `npm run build && OASIS_MOCK=1 npx next start -p 3111`, then `npm run a11y` must print `Total problems: 0` and `npm run e2e` must PASS (it starts with `e2e/hydration.mjs`).
- No hydration errors: never read localStorage, `Date.now()` or `Math.random()` while rendering. Read phone data with `useLocal()` (`app/src/lib/bus.ts`); per-post data with `useMineAll()` (`app/src/ui/hooks.ts`).

## Target architecture (propose, then confirm with the owner before big choices)
- TypeScript everywhere. Web app (PWA, mobile first) + API server + worker/scheduler.
- Postgres for data. Same collections as the prototype: posts, metoo, fixed, pledge, squad, react, price, sales, ventures, msgs, reports, journey (jr), mentors, plus runs and outcomes.
- One "brain" module (triage, research, plan builder, coach) used by three doors: web app, WhatsApp webhook, Claude Code plugin commands (/echo-plan, /echo-test, /echo-next).
- Event table + rules engine for automation (see docs/AUTOMATION.md).
- Languages: English first; Kinyarwanda and French next. Keep all copy in translation files from day one.

## How to work
- Start with a short plan, then build in small milestones, each runnable and tested. Commit often.
- Before anything that sends a real message, spends money or deploys, stop and ask the owner.
- Say plainly what is not verified. No invented statistics.
- Owner is a Rwandan student founder; keep explanations simple and short.

## Milestones
1. (DONE) Repo, TypeScript app skeleton, Postgres schema, auth (Contributors only), seed data.
2. (DONE, browser-local data) Port the Solve path and Oasis plan from the prototype (web, mobile first). Not yet ported: feed, me-too/pledges/squads, mentors, money guide, Oasis chat panel, YouTube/Instagram embeds.
3. (DONE) Oasis brain: triage + plan builder + coach as a server module (`app/src/brain/index.ts`) with tests and a mock mode. "Stuck? Ask Oasis" opens the coach. Not yet: Oasis chat panel, web research with sources, rate limiting.
4. Feed, me-too, pledges, squads, mentors.
5. WhatsApp webhook (sandbox), click-to-chat test message, reminders, quiet hours.
6. Email summaries, mentor handoff, weekly numbers.
7. Claude Code plugin exposing the brain.
8. Privacy notice, consent, Kinyarwanda/French, launch checklist.


## Status
- Oasis brain DONE (branch claude/oasis-brain-m3): triage (phone block, 112 for emergencies, Sell/Fix together/Connect path), coach for every mission with mock mode, /api/oasis/triage and /api/oasis/coach, "Stuck? Ask Oasis" opens the coach. Code in app/src/brain.
- Milestone 3 DONE: short path (Plan, Test, Build, Sell, Grow), dashboard home (one ask per problem), automation module, Claude plugin.
- Paid help DONE in practice mode (no money or messages move): flow, bot relay, helper desk, verified badge, database rules (`0004_paid_help.sql`, tested). Owner to choose: payment company, fee, WhatsApp/email accounts, domain.
- Login DONE (email code, tested against real Supabase Auth on this computer with `npm run e2e:auth`). Next: Supabase project and keys (owner), move posts/me-too/Solve progress to the database, real Claude key, domain, Kinyarwanda and French.
- Contributor pro dashboard DONE (owner decision, Dec 2026): links from other apps play in that platform's own official player inside the feed, like an embed on any website; Echo never restyles them. The box takes the video's real shape (9:16, 16:9, 4:3, 1:1, 21:9, snapped). Player address is rebuilt from a checked id (`app/src/lib/embed.ts`), loads only near the screen, `0005_social_links.sql` checks host and id. Not yet: comments, real cross-posting (needs platform app reviews).
- Milestone 4 DONE: evidence model (origins, 3 scores, stop rule, ladder), contributors (unpaid) with team plans, 5-tab shell and redesign. Rules: no money in the app; sample data is always labelled Sample; invitations are saved locally until accounts exist.
- Oasis agent (owner, Dec 2026, PR 7): `app/src/brain/agent` knows every screen and rule and has a tool per action; reads freely, every change is one tap; no tool pays or sends. Opened from the floating button or from the Oasis button on each post (reads the post at once).
- Solve squeezed (owner, Dec 2026): tap Solve and you are in (no chooser, no hub). Business: Test, Sell, Grow (order-page prompt is a tick in Sell); community: Test, Do the fix, Grow. "Tell Oasis what happened" ("3 said yes", "sold 2 at 500") counts and moves on. Team and Pay a helper sit under it.
- Posts have a small 5-star rating next to Me too (`app/src/ui/Rating.tsx`, kept on the phone until accounts).
- Bots ready to go live (docs/BOTS.md): Oasis answers on WhatsApp and at oasis@ by email, state in Postgres (`0006_bot_store.sql`), signed unsubscribe link. Real sends need the owner's accounts and keys.
- Business-aware Oasis (owner, Dec 2026): ideas are different, so each problem gets a playbook (`app/src/brain/business.ts`: food, farm, transport, education, retail, service, digital, health, community) used in the starter plan, the AI plan prompt, the agent and the build brief. Prices in it are guesses to check.
- Echo connector (owner, Dec 2026): used only to build. Build in Claude / Build in ChatGPT send an Echo code (`E1.`, public plan only, `app/src/brain/connector.ts`); the remote MCP server `/api/mcp` (`app/src/brain/mcp.ts`, read-only tools echo_build and echo_playbook, no sign-in) turns it into a build brief. It cannot post, pay or send. `/connect` shows how to add it. See docs/CONNECTORS.md.
