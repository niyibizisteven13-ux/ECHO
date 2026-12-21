import type { JsonModel } from './oasis';
import { publicContext } from './oasis';
import { AI_NOTE, plain } from './safe';
import type { MissionKind, Problem } from './types';

/** What Oasis knows about where the person is. Numbers only, no private notes. */
export interface CoachContext {
  step: MissionKind;
  mode: 'business' | 'community';
  metoo: number;
  talks: { yes: number; maybe: number; no: number };
  yes10: number;
  tried: number;
  sales: number;
  sold: number;
  spent: number;
  price: number;
  score: number;
}

export interface Coach {
  summary: string;
  actions: string[];
  risk: string;
  ask: string;
  note: string;
  fallback?: boolean;
}

/** Stage names the person can understand, for each mission. */
export const STAGE: Record<MissionKind, string> = {
  auto: 'Plan', share: 'Need', share2: 'Need', rethink: 'Need', talk: 'Problem', talk2: 'Problem', pivot: 'Problem',
  verdict: 'Problem', test: 'Test', test2: 'Test', build: 'Build', idea: 'Idea', name: 'Idea', ask10: 'Ask', need: 'Build', try: 'Test', fixfirst: 'Test',
  price: 'Price', sell: 'Sell', sell2: 'Sell', earn: 'Earn', fix: 'Improve', grow: 'Grow',
};

export const COACH_TASK = (c: CoachContext) =>
  `Coach a first-time founder in Rwanda on the "${STAGE[c.step]}" stage (mission "${c.step}"). Use their numbers. Be concrete, cheap, kind and short. Never suggest taking payments inside Tornship or messaging anyone's contacts for them. Reply as JSON only: {"summary":"2 short sentences on where they are","actions":["exactly 3 things to do this week, one sentence each"],"risk":"the biggest risk in one sentence","ask":"one question to answer next"}. Never put phone numbers in any field.`;

const tot = (c: CoachContext) => c.talks.yes + c.talks.maybe + c.talks.no;

/** Rule-based coach: used in mock mode, with no key, or when the model fails. */
export function coachRules(p: Problem, c: CoachContext): Coach {
  const t = tot(c);
  const left = c.sold - c.spent;
  const R = (summary: string, actions: string[], risk: string, ask: string): Coach => ({ summary, actions, risk, ask, note: AI_NOTE, fallback: true });
  switch (c.step) {
    case 'auto': case 'idea': case 'name':
      return R('You have a problem, not yet a plan. Start with the cheapest version you can do by hand.',
        ['Write who has this problem in 5 words.', 'Write how they cope today.', 'Pick one small fix you can try this week.'],
        'Building something before anyone asks for it.', 'Who exactly has this problem every week?');
    case 'share': case 'share2': case 'rethink':
      return R(`${c.metoo} ${c.metoo === 1 ? 'person has' : 'people have'} said "me too" so far. You need proof that others feel this problem.`,
        ['Send the message to 5 people who have it, not only friends.', 'Post it in one WhatsApp group where they are.', 'Write down every answer, even NO.'],
        'Only asking people who will be polite to you.', 'Who said "me too" first, and why?');
    case 'talk': case 'talk2': case 'pivot':
      return R(t ? `You talked to ${t}: ${c.talks.yes} yes, ${c.talks.maybe} maybe, ${c.talks.no} no.` : 'You have not talked to anyone yet. Five short talks will tell you more than a week of planning.',
        ['Ask: what do you do about this today?', 'Ask: what does it cost you each week?', 'Ask: would you pay to fix it? Do not pitch.'],
        c.talks.no > c.talks.yes ? 'More people say no than yes. The real problem may be different.' : 'Hearing what you want to hear. Ask about the past, not the future.',
        'What did the person who said no do instead?');
    case 'verdict':
      return R(`Your reality score is ${c.score} of 100. ${c.score < 50 ? 'Not enough proof yet.' : 'Enough to start fixing it.'}`,
        c.score < 50 ? ['Talk to 3 more people who have the problem.', 'Ask what they spend on it today.', 'Come back to this step.'] : ['Pick the cheapest fix.', 'Give it a short name.', 'Ask 10 people if they would pay.'],
        'Moving on with weak proof.', 'What is the one thing you still do not know?');
    case 'ask10':
      return R(`${c.yes10} of 10 said yes so far.${c.yes10 >= 3 ? ' That is a real signal.' : ' Aim for at least 3 of 10.'}`,
        ['Ask people who have the problem, not friends.', 'Say the price out loud.', 'Ask each NO: what would make it a yes?'],
        'A polite yes is not proof. Ask them to agree on a day to try it.', 'Which person said yes most clearly?');
    case 'test': case 'test2':
      return R(`${c.talks.yes} yes, ${c.talks.maybe} maybe, ${c.talks.no} no so far. Test with people who have the problem before you build.`,
        ['Send the test message to 5 people who have it.', 'Ask what they do about it today.', 'Count every YES and every NO.'],
        'Counting polite answers from friends as proof.', 'What did the people who said no do instead?');
    case 'build': case 'need':
      return R('Get only what the first version needs. Borrow before you buy.',
        ['Remove anything you can do by hand.', 'Ask a friend or shop to lend you one item.', 'Write the total cost next to each item.'],
        'Spending savings before anyone has paid.', 'What is the one thing you cannot start without?');
    case 'try': case 'fixfirst':
      return R(`${c.tried} of 3 people have tried it.`,
        ['Watch someone use it. Do not explain.', 'Write down where they stopped or got confused.', 'Fix one thing, then try with someone new.'],
        'Explaining too much, so you never see what confuses people.', 'Where did the first person get stuck?');
    case 'price':
      return R(c.price ? `Your price is RWF ${c.price.toLocaleString('en-US')}.` : 'You do not have a price yet.',
        ['Ask 3 people what they pay today for the problem.', 'Make sure the price is above your cost each time.', 'Say the price with confidence.'],
        'A price below your cost: every sale loses money.', 'What do people pay today to cope with this?');
    case 'sell': case 'sell2':
      return R(c.sales ? `You have ${c.sales} ${c.sales === 1 ? 'sale' : 'sales'}. Keep going.` : 'No sale yet. Ten direct asks today is normal.',
        ['Tell 10 people who have the problem, and say the price.', 'Ask each person who said yes before to buy now.', 'Ask every NO: why not?'],
        'Waiting for buyers to come to you.', 'Who is the most likely first buyer, and when will you ask them?');
    case 'earn':
      return R(`In RWF ${c.sold.toLocaleString('en-US')}, out RWF ${c.spent.toLocaleString('en-US')}, left RWF ${left.toLocaleString('en-US')}.`,
        left < 0 ? ['Raise the price a little.', 'Cut the biggest cost.', 'Count every expense this week.'] : ['Keep money for the business separate.', 'Write every sale and cost the same day.', 'Set a sales goal for next week.'],
        left < 0 ? 'Spending more than you earn.' : 'Mixing business money with personal money.', 'What is your biggest cost each week?');
    case 'fix':
      return R('Your customers know what to fix. Ask every one.',
        ['Ask each customer: what is the one thing we should fix?', 'Fix the answer you hear most.', 'Tell them you fixed it.'],
        'Fixing what you like instead of what customers ask for.', 'What did more than one customer say?');
    case 'grow':
      return R(`You have ${c.sales} ${c.sales === 1 ? 'sale' : 'sales'}. Growth starts with happy customers.`,
        ['Ask each customer to bring one more person.', 'Set one goal for next month.', 'Keep one fixed day each week to count sales and costs.'],
        'Growing before the first customers are happy.', 'Who would tell a friend about you this week?');
  }
}

/** Clean AI output into a safe Coach. Missing parts are filled from the rules. */
export function coachNorm(raw: unknown, base: Coach): Coach {
  const j = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const actions = (Array.isArray(j.actions) ? j.actions : []).slice(0, 3).map((a) => plain(a, 160)).filter(Boolean);
  return {
    summary: plain(j.summary, 240) || base.summary,
    actions: actions.length ? actions : base.actions,
    risk: plain(j.risk, 200) || base.risk,
    ask: plain(j.ask, 160) || base.ask,
    note: AI_NOTE,
  };
}

/** Numbers that are safe to send to the model. */
export function coachData(p: Problem, c: CoachContext) {
  return { ...publicContext(p), stage: STAGE[c.step], ...c };
}

/** Coach the person on their current mission. Falls back to the rules if the model is missing or fails. */
export async function buildCoach(p: Problem, c: CoachContext, model: JsonModel | null): Promise<Coach> {
  const base = coachRules(p, c);
  if (!model) return base;
  try {
    const raw = await model.json(`${COACH_TASK(c)}\n\n<data>${JSON.stringify(coachData(p, c))}</data>`);
    if (!raw || typeof raw !== 'object') return base;
    return coachNorm(raw, base);
  } catch {
    return base;
  }
}
