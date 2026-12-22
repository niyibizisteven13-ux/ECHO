# APIs Tornship needs, and how to get each

Checked 22 Dec 2026 on each company's own page. Prices change: check the link before you pay.
Without a key, each part runs in practice mode (rules answer, nothing is sent). `/api/health` shows yes or no for each.

| # | API | What it switches on | Env keys | How to get it | Cost (Dec 2026) |
|---|-----|---------------------|----------|---------------|-----------------|
| 1 | Claude API (Anthropic) | Oasis thinking, plans, the agent, web research | `ANTHROPIC_API_KEY` (Oasis uses Claude Haiku 5.5, `claude-haiku-5-5`; change per job with `OASIS_MODEL`, `OASIS_AGENT_MODEL`, `OASIS_RESEARCH_MODEL`; cap with `OASIS_RESEARCH_DAILY`) | platform.claude.com: sign up, add a card, create a key, set a monthly limit | Haiku 5.5 $0.10 in / $0.50 out per million tokens (prompts up to 100K tokens); web search $10 per 1,000 searches ([pricing](https://platform.claude.com/docs/en/about-claude/pricing)) |
| 2 | Supabase | Database and email-code login | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | supabase.com: new project, run `supabase/migrations` | Free: 500 MB, 50,000 users/month, pauses after a week idle; Pro $25/month ([pricing](https://supabase.com/pricing)) |
| 3 | Domain + hosting | Real https address (TikTok plays, connector, cron) | `NEXT_PUBLIC_MAIN_URL`, `CRON_SECRET` | Buy a name (.rw or .com), host on Vercel or similar | Depends on registrar/host |
| 4 | WhatsApp Cloud API (Meta) | Oasis on WhatsApp, reminders, reach-outs | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | Meta Business account, a number not on WhatsApp, business verification, approved templates; webhook `/api/whatsapp/webhook` | Replies inside the 24-hour window are free; templates are paid per message ([pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)) |
| 5 | Resend | Email summaries, replies, oasis@ | `RESEND_API_KEY`, `EMAIL_FROM`, `INBOUND_EMAIL_SECRET` | resend.com: sign up, verify the domain | Free 3,000/month (100/day); Pro $20/month ([pricing](https://resend.com/pricing)) |
| 6 | YouTube Data API | Video facts and top comments | `YOUTUBE_API_KEY` (`YOUTUBE_DAILY_UNITS`) | Google Cloud Console: new project, enable YouTube Data API v3, create an API key | Free, 10,000 units a day |
| 7 | Payments (later) | Paid help for real | none yet | MTN MoMo API Rwanda: sandbox, then contract details ([go live](https://momodeveloper.mtn.co.rw/go-live)); documents not listed there, ask MTN. Or a gateway (Flutterwave, Pesapal) | Not checked |

Keys you make yourself (32 random bytes each, e.g. `openssl rand -hex 32`): `PHONE_SALT`, `ECHO_DATA_KEY`, `CRON_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `INBOUND_EMAIL_SECRET`. Keep them only on the server.

## Oasis research cost guard
Each research run is at most 4 web searches (about $0.04 plus tokens). Oasis researches every new post once
(cached a day per post), plus questions people ask. `OASIS_RESEARCH_DAILY` caps runs per day (default 300,
so at most about $12 a day in searches); past the cap Oasis answers from its playbooks.
