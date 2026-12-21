import { playbookFor } from './business';
import type { Kit, MissionKind, Problem, ProblemModel, Way } from './types';

const has = (text: string, words: string[]) =>
  words.some((w) => new RegExp('\\b' + w.trim() + 's?\\b').test(text));

const WHO: Array<[string, string]> = [
  ['moto', 'Moto riders'], ['rider', 'Moto riders'], ['farmer', 'Farmers'], ['shop', 'Shop owners'],
  ['student', 'Students'], ['parent', 'Parents'], ['trader', 'Women traders'], ['youth', 'Youth'], ['worker', 'Workers'],
];

/** Guess whether a problem is a community fix or a business, and which way to solve it. Keyword rules, not AI. */
export function problemModel(p: Problem): ProblemModel {
  const t = `${p.title} ${p.body ?? ''} ${p.category ?? ''}`.toLowerCase();
  const community = has(t, ['water', 'road', 'toilet', 'sanitation', 'waste', 'garbage', 'drainage', 'electric', 'flood', 'pollution', 'public', 'street']);
  // Buying water from a jerrycan seller is still a public problem: only selling words make it a business.
  const selling = has(t, ['sell', 'shop', 'business', 'customer', 'market']);
  const digital = has(t, ['app', 'online', 'website', 'phone', 'mobile', 'platform', 'data', 'information', 'balance', 'digital', 'internet', 'sms', 'ussd', 'whatsapp', 'record', 'track', 'know', 'price', 'daily', 'check', 'cannot see']);
  const connect = has(t, ['find', 'meet', 'job', 'match', 'ride', 'transport', 'connect', 'book', 'hire', 'buyers', 'sellers']);
  const near = has(t, ['far', 'walk', 'distance', 'deliver', 'stock', 'supply', 'farm', 'shortage', 'run out', 'available']);
  const cost = has(t, ['expensive', 'cost', 'afford', 'cheap', 'loan', 'debt', 'fees']);
  const way: Way = digital ? 'Give information' : connect ? 'Connect people' : near ? 'Bring it closer' : cost ? 'Cut the cost' : 'Make it easy';
  const label = community && !selling ? 'community fix' : digital ? 'information fix' : connect ? 'matching fix' : near ? 'supply fix' : cost ? 'cost fix' : 'service fix';
  const g = WHO.find((x) => t.includes(x[0]));
  return { mode: community && !selling ? 'community' : 'business', way, label, who: g ? g[1] : 'People' };
}

const STOP = new Set('the and for with because from how why when who what where cannot cant lose loses lost need needs have many most every each some more very their there they them this that these those into over after before while daily weekly week day days month year years people'.split(' '));

export function nameIdeas(p: Problem): [string, string, string] {
  const words = (p.title.toLowerCase().match(/[a-z]{4,}/g) ?? [])
    .filter((x) => !STOP.has(x))
    .map((x, i) => [x, i] as const)
    .sort((a, b) => a[0].length - b[0].length || b[1] - a[1]);
  const k = words[0]?.[0] ?? 'echo';
  const K = k[0].toUpperCase() + k.slice(1, 9);
  return [K + 'wise', K + 'Now', K + 'Go'];
}

export interface PlanInput { talks: number; metoo: number; isIdea?: boolean }

/**
 * The ordered missions for one problem, as few as possible. Oasis plans by itself ('auto' is a short wait, no tap).
 * Business: Test, Sell, Grow (Oasis prepares the build inside Sell). Community fix: Test, Do it, Grow.
 * Extra missions are added only when a result needs them.
 */
export function makePlan(_input: PlanInput, m: ProblemModel, opts: { canSet: boolean; hasKit: boolean }): MissionKind[] {
  const pl: MissionKind[] = [];
  if (opts.canSet && !opts.hasKit) pl.push('auto');
  pl.push('test');
  pl.push(m.mode === 'business' ? 'sell' : 'build');
  pl.push('grow');
  return pl;
}

/** After the plan is accepted the idea and name missions are already filled in. */
export function dropFilled(plan: MissionKind[]): MissionKind[] {
  return plan.filter((k) => k !== 'idea' && k !== 'name');
}

const WAY_TITLE: Record<Way, string> = {
  'Give information': 'Send the answer by WhatsApp',
  'Bring it closer': 'Bring it closer to them',
  'Connect people': 'Connect the two sides',
  'Cut the cost': 'Cut the cost for them',
  'Make it easy': 'Make it easy for them',
};

/** Starter plan when Oasis (AI) is not available. Shaped by the business playbook: a food stall and a moto service start differently. */
export function kitFallback(p: Problem, m: ProblemModel): Kit {
  const biz = m.mode === 'business';
  const b = playbookFor(p);
  const price = biz ? (b.price || 1000) : 0;
  return {
    who: m.who,
    cope: '',
    idea: { title: WAY_TITLE[m.way], how: b.kind === 'community' || !biz ? `Do it by hand for one group of ${m.who.toLowerCase()} near you before you build anything.` : b.start },
    name: nameIdeas(p)[0],
    price,
    cost: biz ? (b.cost || 300) : 0,
    say: `I want to fix this: ${p.title}. ${biz ? b.ask : 'Do you have this problem too?'} Reply YES or NO.`,
    needs: b.needs.slice(0, 2),
    week: [`Day 1: send the message to 5 people in ${b.where}`, 'Day 2-3: talk to the ones who said YES', `Day 4-7: try it by hand with 3 people and count ${b.count}`],
    earn: biz
      ? `Charge per ${b.unit}. Start near ${price} RWF and check the price with real people first.`
      : 'This looks like a community fix. It may not earn money, but pledges and helpers can solve it.',
    risk: b.risk,
    fallback: true,
  };
}

const PHONE = /\+?\d[\d\s-]{6,}\d/g;
const str = (x: unknown, n: number) => String(x ?? '').replace(PHONE, '').slice(0, n);
const num = (x: unknown) => Math.max(0, Math.min(99_999_999, Math.round(Number(x) || 0)));
const arr = (x: unknown, n: number, m: number) => (Array.isArray(x) ? x : []).slice(0, n).map((y) => str(y, m)).filter(Boolean);

/** Clean AI output into a safe Kit: trims lengths, strips phone numbers, clamps numbers. */
type Raw = Record<string, unknown> | null | undefined;
export function kitNorm(raw: unknown, p: Problem, m: ProblemModel): Kit {
  const j = raw as Raw;
  const i = ((j && j.idea) || {}) as Record<string, unknown>;
  return {
    who: str(j?.who, 40) || m.who,
    cope: str(j?.cope, 100),
    idea: { title: str(i.title, 80) || 'Start small by hand', how: str(i.how, 240) },
    name: str(j?.name, 30).replace(/\s+/g, '') || nameIdeas(p)[0],
    price: m.mode === 'business' ? num(j?.price) : 0,
    cost: num(j?.cost),
    say: str(j?.say, 300) || `I want to fix this: ${p.title}. Do you have this problem too? Reply YES or NO.`,
    needs: arr(j?.needs, 3, 40),
    week: arr(j?.week, 3, 120),
    earn: str(j?.earn, 200),
    risk: str(j?.risk, 200),
  };
}
