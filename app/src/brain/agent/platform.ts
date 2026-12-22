/**
 * Everything Oasis knows about Echo itself: every screen, what it is for, and the rules.
 * One place, used by the agent's system prompt, the rule-based answers and the "explain" tool.
 * Keep it in step with CLAUDE.md when screens change.
 */

export interface Screen { route: string; name: string; what: string; words: string[] }

/** Screens Oasis can explain and open. Only these routes can be opened by an action. */
export const SCREENS: Screen[] = [
  { route: '/', name: 'Home', what: 'The 17 Global Goals as topics on top (one word each: Poverty, Hunger, Health ... Partnerships; tap one to see its posts), then a feed of problem posts. Each post has Me too, Proof, Share, Save and one main button that fits the post: Report (a public service problem: a letter to the office in charge), Invest (a pitch), Start (people would pay), Act (fix it together), Join (a challenge), Follow (an update), or Respond for leaders. More ways (three dots) lists the others.', words: ['home', 'feed', 'topics', 'goals', 'sdg'] },
  { route: '/discover', name: 'Discover', what: 'Browse and search every problem by topic and place.', words: ['discover', 'browse', 'search', 'explore', 'find'] },
  { route: '/new', name: 'Post', what: 'Post a problem like an Instagram post: pick a photo or a text card, edit, then share with a caption and place. Oasis picks the topic; you can change it. The draft stays on your phone.', words: ['post', 'new', 'share a problem', 'write'] },
  { route: '/solve', name: 'Solve', what: 'Your projects. Each one shows only its next step. Oasis plans the steps: Plan, Test, Build, Sell, Grow.', words: ['solve', 'project', 'next step', 'mission', 'plan'] },
  { route: '/you', name: 'You', what: 'Your profile, your posts and saved posts. Edit profile adds roles such as Journalist, Researcher, Organization, Leader, Business or Helper.', words: ['you', 'profile', 'me', 'saved', 'role', 'bio'] },
  { route: '/join', name: 'Join', what: 'Make one general account: your name, then the topics and area you follow.', words: ['join', 'sign up', 'account', 'register'] },
  { route: '/login', name: 'Log in', what: 'Log in with a 6-digit code sent to your email.', words: ['login', 'log in', 'sign in', 'code'] },
  { route: '/connect', name: 'Connect Tornship', what: 'Connect the Tornship connector in Claude or ChatGPT. Used only to build: at the Build step, Build in Claude or ChatGPT sends the plan code and the connector turns it into a build brief. It cannot post, pay or send.', words: ['connect', 'connector', 'chatgpt', 'claude', 'build', 'plugin', 'mcp'] },
  { route: '/oasis', name: 'About Oasis', what: 'What Oasis does (plans, knows your numbers, writes the words, remembers you) and how it behaves (checks every answer, never acts or sends for you, data stays on the phone).', words: ['oasis', 'about oasis', 'what can you do', 'who are you'] },
  { route: '/contributors', name: 'Contributors', what: 'Invited contributors and helpers. Only invited contributors can write; helpers answer paid help requests.', words: ['contributor', 'helper', 'invite', 'desk'] },
];

export const screenFor = (route: string) => SCREENS.find((s) => s.route === route) ?? null;

/** Routes an action may open: the screens above, plus a post, a solve project or a help request. */
export function safeRoute(route: unknown): string | null {
  const r = String(route ?? '').trim();
  if (SCREENS.some((s) => s.route === r)) return r;
  if (/^\/(post|solve|help\/ask|report|invest)\/[A-Za-z0-9_-]{1,60}$/.test(r)) return r;
  if (/^\/help\/[A-Za-z0-9_-]{1,60}$/.test(r)) return r;
  return null;
}

/** The rules Oasis must follow and explain. Short, because they go into every prompt. */
export const RULES = [
  'Posting, Me too and the Solve path are free.',
  'Paid help: a person can pay a helper for work. Tornship keeps a 10% fee and the helper is paid only when the person confirms the work. Right now it is practice mode: no money moves until the owner connects a licensed payment company.',
  'Tornship never moves money for a sale. People earn through their own mobile money or bank.',
  'Phone numbers and emails are never shown or written in posts, chat or Oasis. Tornship\'s bot passes WhatsApp messages; the number stays hidden.',
  'Tornship never messages anyone\'s contacts. WhatsApp only after opt-in, no messages 20:00-07:00, at most one nudge a day, Reply STOP to end. Right now nothing is sent: practice mode.',
  'Only invited contributors can write as contributors. Organizations show "not verified" until an admin checks them.',
  'Sample posts are labelled Sample. They are examples, not real people.',
];

export const PLATFORM = [
  'Tornship is an app for Rwanda. A person posts a problem; Oasis (you) builds a plan: who has it, the cheapest fix, a name, a price guess, a message to test with 5 people, and the first week. Then a coach loop: do this, tap what happened, next step.',
  'Screens:',
  ...SCREENS.map((s) => `- ${s.name} (${s.route}): ${s.what}`),
  '- A post (/post/<id>): picture, words, evidence (how many said me too, interviews, would pay), the main button (Report, Invest, Start, Act, Join, Follow or Respond) and Pay a helper.',
  '- Report (/report/<id>): Oasis writes a short formal letter to the office in charge (WASAC, REG, RURA, RTDA, district offices, sector office, MINALOC via Irembo, Ombudsman) from the post\'s own facts. The person copies, emails or shares it; Tornship never sends it. The sector and district are named from the place on the post; follow up after 2 weeks, then go up: sector, district, MINALOC via Irembo.',
  '- Invest (/invest/<id>): Oasis brief from the post\'s own numbers: stage (Idea, Tested, Selling, Not yet), facts, three scores, a rough money picture (playbook guess), risks, questions to ask, pay in parts (40/30/30 after milestones), stay safe, the deal (Gift, Loan in months, Share of sales until 1.5 times is back, or Share of the business; the founder picks it when posting, otherwise Oasis suggests by stage: Idea gift, Tested loan, Selling share of sales), then an offer saved on the phone on those terms, Where it stands (the backer taps what happened: founder said yes, met, signed, each part paid, paid back) and a plain agreement to fill in and sign from "Founder said yes". Tornship never holds or moves money and never says to invest.',
  '- Solve project (/solve/<id>): one thing per screen; Oasis does the work and the person taps what happened.',
  '- Pay a helper (/help/ask/<postId>): pick a helper (verified first), ask, the helper sets a price, pay (practice), work, confirm.',
  'Rules:',
  ...RULES.map((r) => `- ${r}`),
].join('\n');
