import { businessPotential, problemConfidence, shouldStop, solutionEvidence } from '@/evidence/score';
import type { Evidence, Origin, SolutionEvidence } from '@/evidence/types';
import { businessKind, playbook, type BizKind } from './business';

/**
 * Oasis's brief for someone thinking of backing an idea. Built only from what the post and its
 * evidence say, so every line can be checked; the playbook numbers are labelled as guesses.
 * It never says "invest": it says what is known, what is not, what to ask and how to stay safe.
 */
export type Stage = 'Idea' | 'Tested' | 'Selling' | 'Not yet';

export interface InvestBrief {
  stage: Stage;
  /** One line: the strongest real number, or what is missing. */
  headline: string;
  /** Facts from the post, each one checkable. */
  facts: string[];
  /** A rough money picture from the playbook. Always a guess. */
  money?: { unit: string; price: number; cost: number; units: number; text: string };
  risks: string[];
  questions: string[];
  /** Pay in parts: what each part is for and what must be true first. */
  parts: Array<{ share: number; when: string }>;
  safe: string[];
  /** The three scores, 0-100. */
  scores: { problem: number; business: number; solution: number };
}

export interface InvestInput {
  title: string;
  body?: string;
  category?: string;
  area?: string;
  sample?: boolean;
  origin?: Origin;
  pitch?: { ask: number; uses: string[]; needs: string[]; proof?: string };
}

const KIND_Q: Record<BizKind, string> = {
  food: 'How much food is wasted each week now, and how will you keep it fresh?',
  farm: 'Who buys the harvest, at what price, and when do they pay?',
  transport: 'Who owns the vehicle, and who pays for fuel and repairs?',
  education: 'How many students pay each month, and when do they pay?',
  retail: 'Where does the stock come from, and how many days does it take to sell?',
  service: 'How many customers can one person serve in a day?',
  digital: 'How will people pay, and who keeps it running each day?',
  health: 'Which licence or approval does this need, and do you have it?',
  community: 'Who will own and look after it once it is built?',
};

const FREQ_TEXT: Record<Evidence['frequency'], string> = { daily: 'every day', weekly: 'every week', monthly: 'every month', rare: 'rarely', unknown: '' };
/** "plate" -> "plates", "class" -> "classes". */
export const plural = (w: string) => (/(s|x|z|ch|sh)$/.test(w) ? w + 'es' : w + 's');
const rwf = (n: number) => 'RWF ' + Math.round(n).toLocaleString('en-US');

export function investBrief(p: InvestInput, ev: Evidence, sol: SolutionEvidence): InvestBrief {
  const kind = businessKind(p);
  const pb = playbook(kind);
  const origin = p.origin ?? 'community';
  const scores = { problem: problemConfidence(ev, origin), business: businessPotential(ev), solution: solutionEvidence(sol) };
  const stop = shouldStop(ev, sol);
  const asked = Math.max(ev.interviews, sol.asked);

  const stage: Stage = stop.stop ? 'Not yet' : sol.paid > 0 || sol.orders > 0 ? 'Selling' : ev.wouldPay > 0 || sol.yes > 0 ? 'Tested' : 'Idea';
  const headline = stop.stop ? stop.reason!
    : sol.paid > 0 ? `${sol.paid} paid so far${sol.repeat ? `, ${sol.repeat} came back` : ''}.`
    : sol.orders > 0 ? `${sol.orders} ${sol.orders === 1 ? 'order' : 'orders'}, nobody has paid yet.`
    : ev.wouldPay > 0 ? `${ev.wouldPay} of ${Math.max(asked, ev.wouldPay)} asked said they would pay. No sales yet.`
    : 'Nobody has said they would pay yet.';

  const facts: string[] = [];
  if (p.pitch?.ask) facts.push(`Asks for ${rwf(p.pitch.ask)} to start.`);
  if (ev.affected) facts.push(`${ev.affected} ${ev.affected === 1 ? 'person says' : 'people say'} they have this problem.`);
  if (asked) facts.push(`${asked} ${asked === 1 ? 'person' : 'people'} interviewed.`);
  if (ev.wouldTest) facts.push(`${ev.wouldTest} ${ev.wouldTest === 1 ? 'person said they' : 'people said they'} would try it.`);
  if (FREQ_TEXT[ev.frequency]) facts.push(`The problem happens ${FREQ_TEXT[ev.frequency]}.`);
  if (ev.alternative) facts.push(`Today people: ${ev.alternative.replace(/\.$/, '').toLowerCase()}.`);
  if (p.pitch?.proof) facts.push(`Founder's proof: ${p.pitch.proof.replace(/\.$/, '')}.`);

  let money: InvestBrief['money'];
  const margin = pb.price - pb.cost;
  if (p.pitch?.ask && kind !== 'community' && margin > 0) {
    const units = Math.ceil(p.pitch.ask / margin);
    money = { unit: pb.unit, price: pb.price, cost: pb.cost, units,
      text: `If a ${pb.unit} sells for about ${rwf(pb.price)} and costs about ${rwf(pb.cost)}, about ${units.toLocaleString('en-US')} ${plural(pb.unit)} pay back ${rwf(p.pitch.ask)}.` };
  }

  const risks: string[] = [];
  if (p.sample) risks.push('This is a sample post, not a real founder.');
  if (asked < 5) risks.push(`Only ${asked} ${asked === 1 ? 'person' : 'people'} interviewed. Five is the minimum to trust a yes.`);
  if (sol.paid === 0) risks.push('Nobody has paid yet. Saying yes is not paying.');
  if (!ev.lossVerified && /lose|loss|spoil|waste/i.test(`${p.title} ${p.body ?? ''}`)) risks.push('The loss is reported, not checked.');
  if (ev.corrections > 0) risks.push(`${ev.corrections} open ${ev.corrections === 1 ? 'correction' : 'corrections'} on this post.`);
  risks.push(pb.risk);

  const questions = [
    'Can I see the place and meet the first customers?',
    p.pitch?.uses.length ? 'Can you show prices for each thing the money buys?' : 'What exactly will the money buy?',
    KIND_Q[kind],
    'What will you show me after 30 days, and how often will you report?',
    'If it does not work, what happens to the money and the things it bought?',
  ];

  const first = p.pitch?.uses[0]?.toLowerCase();
  const parts = [
    { share: 40, when: first ? `Now, for ${first}. Receipts within a week.` : 'Now, for the first thing on the list. Receipts within a week.' },
    { share: 30, when: `After the first 10 ${plural(pb.unit)} are sold and paid.` },
    { share: 30, when: `After a month of numbers: ${pb.count}.` },
  ];

  const safe = [
    'Meet in person and see the place before any money moves.',
    'Agree in writing: the amount, what it buys, what you get back (a share, a loan or a gift) and when.',
    'Pay in parts, each after the step before it is done.',
    'Pay through your own mobile money or bank, to an account in the founder\'s name. Tornship does not hold or move money.',
    'For a share or a loan, have the agreement checked by a notary or lawyer.',
  ];

  return { stage, headline, facts, money, risks, questions, parts, safe, scores };
}
