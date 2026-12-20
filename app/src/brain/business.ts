import type { Problem } from './types';

/**
 * Business playbooks. Ideas are different: a food stall, a moto service and a tutoring class
 * test, price, sell and build in different ways. Oasis picks one playbook per problem
 * (keyword rules, no AI) and uses it in the plan, the test message, the price guess and the build brief.
 * Prices are starting guesses in RWF, never facts: the person checks them with real customers.
 */
export type BizKind = 'food' | 'farm' | 'transport' | 'education' | 'retail' | 'service' | 'digital' | 'health' | 'community';

export interface Playbook {
  kind: BizKind;
  label: string;
  /** What one sale is, e.g. "plate", "ride". */
  unit: string;
  price: number;
  cost: number;
  /** The cheapest first fix, done by hand. */
  start: string;
  /** What to ask 5 people, in the message. */
  ask: string;
  /** Where the first customers are. */
  where: string;
  /** What to build at the Build step, in plain words. */
  build: string[];
  /** Two one-word things to get first (shown as a title, 4 words max). */
  needs: string[];
  risk: string;
  /** What to count each week. */
  count: string;
}

const P: Record<BizKind, Playbook> = {
  food: {
    kind: 'food', label: 'Food', unit: 'plate', price: 1500, cost: 900,
    start: 'Cook a small batch and take orders the day before, so nothing is wasted.',
    ask: 'Would you order it for lunch tomorrow at this price?',
    where: 'offices, schools and markets near you at lunch time',
    build: ['a menu with prices and a photo of each dish', 'an order form: name, dish, how many, pick-up or delivery time', 'a daily order list to cook from'],
    needs: ['Containers', 'Phone'],
    risk: 'Food that is not sold spoils; take orders first and keep it clean and safe.',
    count: 'plates sold and food thrown away',
  },
  farm: {
    kind: 'farm', label: 'Farm', unit: 'kg', price: 800, cost: 500,
    start: 'Collect from 3 farmers and sell to 1 buyer before buying any equipment.',
    ask: 'Would you buy or sell through us this week, and how many kg?',
    where: 'cooperatives, market traders and restaurants',
    build: ['a price list by kg that is easy to update each week', 'a form for farmers to say what they have and when', 'a buyer order form with pick-up place', 'a sheet that matches supply and orders'],
    needs: ['Scale', 'Crates'],
    risk: 'Prices change by season and harvest can spoil; agree price and pick-up before you collect.',
    count: 'kg sold and kg lost',
  },
  transport: {
    kind: 'transport', label: 'Transport', unit: 'ride', price: 1000, cost: 600,
    start: 'Run one fixed route at one busy time by hand with riders you trust.',
    ask: 'Would you book this ride for tomorrow at this price?',
    where: 'bus stops, schools and workplaces on one route',
    build: ['a booking form: from, to, time, how many people', 'a list of trusted riders and their times', 'a daily trip sheet'],
    needs: ['Helmets', 'Riders'],
    risk: 'Safety comes first: only licensed riders, helmets, and no overloading.',
    count: 'rides booked and rides missed',
  },
  education: {
    kind: 'education', label: 'Learning', unit: 'class', price: 2000, cost: 500,
    start: 'Teach one small group for one week before making any course.',
    ask: 'Would your child (or you) join a class this week at this price?',
    where: 'parents at school gates, churches and youth groups',
    build: ['a class timetable with price', 'a sign-up form: name, level, which class', 'an attendance and progress sheet'],
    needs: ['Classroom', 'Notebooks'],
    risk: 'Parents pay for results; show progress after each week.',
    count: 'learners who come back',
  },
  retail: {
    kind: 'retail', label: 'Shop', unit: 'item', price: 1000, cost: 700,
    start: 'Buy a small stock of the 3 things people ask for most and sell them first.',
    ask: 'Would you buy it from us this week at this price?',
    where: 'neighbours, WhatsApp groups and people passing the shop',
    build: ['a WhatsApp catalog: photo, name, price for each item', 'an order form with delivery or pick-up', 'a stock and sales sheet'],
    needs: ['Stock', 'Phone'],
    risk: 'Stock that does not sell ties up money; buy small and buy again.',
    count: 'items sold and money left',
  },
  service: {
    kind: 'service', label: 'Service', unit: 'job', price: 3000, cost: 1000,
    start: 'Do the job by hand for 3 customers and ask what they would pay next time.',
    ask: 'Would you book this job this week at this price?',
    where: 'neighbours, small shops and WhatsApp groups nearby',
    build: ['a list of services with a price for each', 'a booking form: what, where, when', 'a job sheet with paid or not paid'],
    needs: ['Tools', 'Phone'],
    risk: 'People trust people they know; ask each happy customer for one name.',
    count: 'jobs done and repeat customers',
  },
  digital: {
    kind: 'digital', label: 'Information', unit: 'month', price: 500, cost: 100,
    start: 'Send the answer by WhatsApp by hand to 10 people every day before building an app.',
    ask: 'Would you pay a small amount each month to get this by WhatsApp?',
    where: 'WhatsApp groups of the people who have the problem',
    build: ['a one-page site that says what you send and how to join', 'a sign-up form (name and what they want to know)', 'a sheet of who joined and who paid'],
    needs: ['Phone', 'Data'],
    risk: 'Wrong information loses trust fast; say where it comes from and the date.',
    count: 'people who joined and people who paid',
  },
  health: {
    kind: 'health', label: 'Health', unit: 'visit', price: 1000, cost: 500,
    start: 'Connect people to the nearest licensed health worker; do not give medical advice yourself.',
    ask: 'Would you use this to reach a health worker faster?',
    where: 'health centres, community health workers and parents',
    build: ['a page listing licensed places with hours and what they offer', 'a request form: what help, which area', 'a follow-up sheet'],
    needs: ['Partner', 'Phone'],
    risk: 'Health needs a licensed professional; Echo only connects. In an emergency call 112.',
    count: 'people helped to reach care',
  },
  community: {
    kind: 'community', label: 'Community', unit: 'household', price: 0, cost: 0,
    start: 'Gather 5 neighbours, agree one small fix, and ask the local leader on the same day.',
    ask: 'Would you join a small group to fix this together?',
    where: 'neighbours, the village or cell leader, umuganda',
    build: ['a one-page plan: the problem, the fix, who does what', 'a sign-up form for helpers and pledges', 'a progress sheet with photos before and after'],
    needs: ['Neighbours', 'Leader'],
    risk: 'Fixes stall without an owner; give each task one name and a date.',
    count: 'people who joined and tasks done',
  },
};

const WORDS: Array<[BizKind, string[]]> = [
  ['health', ['health', 'clinic', 'hospital', 'medicine', 'pharmacy', 'sick', 'doctor', 'nurse', 'malaria', 'pregnan', 'baby']],
  ['community', ['water', 'road', 'toilet', 'sanitation', 'waste', 'garbage', 'drainage', 'flood', 'street light', 'public']],
  ['food', ['food', 'lunch', 'meal', 'restaurant', 'cook', 'breakfast', 'snack', 'bakery', 'bread', 'juice', 'milk']],
  ['farm', ['farm', 'farmer', 'harvest', 'crop', 'tomato', 'potato', 'maize', 'beans', 'banana', 'coffee', 'cow', 'chicken', 'egg', 'seed', 'fertili']],
  ['transport', ['moto', 'rider', 'bus', 'taxi', 'transport', 'ride', 'delivery', 'deliver', 'travel', 'bike']],
  ['education', ['school', 'student', 'class', 'learn', 'teach', 'tutor', 'exam', 'english', 'course', 'skill', 'training']],
  ['digital', ['app', 'online', 'website', 'information', 'data', 'sms', 'whatsapp', 'internet', 'balance', 'digital', 'know the price']],
  ['retail', ['shop', 'sell', 'stock', 'clothes', 'shoes', 'phone case', 'airtime', 'boutique', 'market', 'buy']],
  ['service', ['repair', 'clean', 'salon', 'hair', 'tailor', 'print', 'laundry', 'fix', 'plumb', 'electric', 'mechanic']],
];

/** Pick the playbook for a problem. Order matters: safety (health) and community first. */
export function businessKind(p: Pick<Problem, 'title' | 'body' | 'category'>): BizKind {
  const t = ` ${p.title} ${p.body ?? ''} ${p.category ?? ''} `.toLowerCase();
  for (const [k, ws] of WORDS) if (ws.some((w) => t.includes(w))) return k;
  return 'service';
}

export function playbook(kind: BizKind): Playbook {
  return P[kind];
}

export function playbookFor(p: Pick<Problem, 'title' | 'body' | 'category'>): Playbook {
  return P[businessKind(p)];
}

export const BIZ_KINDS = Object.keys(P) as BizKind[];

/** One paragraph Oasis (the model) reads so its plan fits this kind of business. Public facts only. */
export function playbookText(b: Playbook): string {
  return `Kind of business: ${b.label}. One sale is one ${b.unit}. Start: ${b.start} First customers: ${b.where}. Ask them: ${b.ask} Build later: ${b.build.join('; ')}. Count each week: ${b.count}. Main risk: ${b.risk} Starting price guess ${b.price} RWF per ${b.unit}, cost ${b.cost} RWF (a guess to check with real people).`;
}
