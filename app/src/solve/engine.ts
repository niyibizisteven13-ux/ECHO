import { dropFilled, makePlan, problemModel } from '@/brain/model';
import type { Kit, MissionKind, Problem, ProblemModel } from '@/brain/types';

export type Phase = 'do' | 'res';
export type Pay = 'yes' | 'maybe' | 'no';
export type Outcome = 'ok' | 'weak' | 'bad' | 'again' | 'keep';

export interface SolveState {
  plan: MissionKind[];
  pi: number;
  ph: Partial<Record<MissionKind, Phase>>;
  kit?: Kit;
  metoo: number;
  talks: Pay[];
  yes10: number;
  tried: number;
  needs: { label: string; cost: number }[];
  venture: { name: string; price: number; cost: number; goal: number };
  sales: number[];
  expenses: number[];
  improvements: string[];
  done: boolean;
}

/** Missions with a single screen (no "what happened?" phase). */
export const ONE = new Set<MissionKind>(['auto', 'test', 'test2', 'build', 'verdict', 'idea', 'name', 'need', 'price', 'earn', 'fix', 'grow']);

export const COLOR: Record<MissionKind, string> = {
  auto: '#7C3AED', test: '#CA8A04', test2: '#CA8A04', build: '#0891B2', share: '#2347F5', share2: '#2347F5', rethink: '#E11D48', talk: '#CA8A04', talk2: '#CA8A04',
  pivot: '#E11D48', verdict: '#16A34A', idea: '#7C3AED', name: '#9333EA', ask10: '#EA580C', need: '#0891B2',
  try: '#CA8A04', fixfirst: '#E11D48', price: '#16A34A', sell: '#2347F5', sell2: '#2347F5', earn: '#12A150',
  fix: '#E11D48', grow: '#7C3AED',
};

export const CHIP: Record<MissionKind, string> = {
  auto: '✨ Oasis plan', test: '🎯 Test', test2: '🎯 Test', build: '🛠 Build', share: '🌱 Need', share2: '🌱 Need', rethink: '🌱 Need', talk: '🎯 Problem', talk2: '🎯 Problem',
  pivot: '🎯 Problem', verdict: '🎯 Problem', idea: '💡 Idea', name: '💡 Idea', ask10: '🙋 Ask', need: '🛠 Build',
  try: '🧪 Test', fixfirst: '🧪 Test', price: '🏷️ Price', sell: '💰 Sell', sell2: '💰 Sell', earn: '📈 Earn',
  fix: '🔧 Improve', grow: '🚀 Grow',
};

/** Where a problem's Solve progress is kept on this phone. */
export const SOLVE_KEY = (id: string) => `echo:solve:${id}`;

export function initState(p: Problem): SolveState {
  const m = problemModel(p);
  return {
    plan: makePlan({ talks: 0, metoo: 1 }, m, { canSet: true, hasKit: false }),
    pi: 0, ph: {}, metoo: 1, talks: [], yes10: 0, tried: 0, needs: [],
    venture: { name: '', price: 0, cost: 0, goal: 0 }, sales: [], expenses: [], improvements: [], done: false,
  };
}

export const kind = (s: SolveState): MissionKind => s.plan[Math.max(0, Math.min(s.plan.length - 1, s.pi))];
export const phase = (s: SolveState): Phase => (ONE.has(kind(s)) ? 'do' : s.ph[kind(s)] ?? 'do');
export const isLast = (s: SolveState) => s.pi >= s.plan.length - 1;
export const pct = (s: SolveState) => Math.round((100 * (s.pi + 1)) / s.plan.length);

const clone = (s: SolveState): SolveState => structuredClone(s);

export function next(s: SolveState): SolveState {
  const n = clone(s);
  if (isLast(n)) n.done = true; else n.pi += 1;
  return n;
}

/** Back from "what happened?" returns to the action; otherwise goes to the previous mission. */
export function back(s: SolveState): SolveState {
  const n = clone(s);
  const k = kind(n);
  if (!ONE.has(k) && phase(n) === 'res') n.ph[k] = 'do';
  else n.pi = Math.max(0, n.pi - 1);
  return n;
}

/** "I did it": flips a mission from the action to "what happened?". */
export function did(s: SolveState): SolveState {
  const n = clone(s);
  const k = kind(n);
  if (!ONE.has(k)) n.ph[k] = 'res';
  return n;
}

function insertAfter(n: SolveState, k: MissionKind) {
  if (!n.plan.includes(k)) n.plan.splice(n.pi + 1, 0, k);
  n.pi += 1;
  n.ph[k] = 'do';
}

export const RES: Partial<Record<MissionKind, { q: string; options: Array<[Outcome, string, string]> }>> = {
  share: { q: 'Did anyone say me too?', options: [['ok', '🙋', 'Some said me too'], ['weak', '😐', 'No answer yet'], ['bad', '🙅', 'They said it is not a problem']] },
  share2: { q: 'Did anyone say me too?', options: [['ok', '🙋', 'Some said me too'], ['weak', '😐', 'No answer yet'], ['bad', '🙅', 'They said it is not a problem']] },
  rethink: { q: 'Did you learn something?', options: [['ok', '💡', 'Yes, I found it'], ['weak', '🤷', 'Still not sure']] },
  talk: { q: 'What did they say?', options: [['ok', '😍', 'Most would pay'], ['weak', '🤔', 'Mixed'], ['bad', '🙅', 'Nobody would pay']] },
  talk2: { q: 'What did they say?', options: [['ok', '😍', 'Most would pay'], ['weak', '🤔', 'Mixed'], ['bad', '🙅', 'Nobody would pay']] },
  pivot: { q: 'What will you do?', options: [['again', '🔁', 'Ask more people'], ['keep', '➡️', 'Keep going anyway']] },
  ask10: { q: 'How many said yes?', options: [['ok', '😍', 'Most said yes'], ['weak', '🤔', 'Some said yes'], ['bad', '🙅', 'Few or none']] },
  try: { q: 'How did it go?', options: [['ok', '😍', 'It worked'], ['weak', '🤔', 'They were confused'], ['bad', '🙅', 'They did not want it']] },
  fixfirst: { q: 'Did you fix it?', options: [['ok', '✅', 'Fixed and tried again'], ['weak', '⏭', 'Skip for now']] },
  sell: { q: 'Did you sell?', options: [['ok', '💰', 'I made a sale'], ['weak', '😐', 'No sale yet']] },
  sell2: { q: 'Did you sell?', options: [['ok', '💰', 'Someone bought'], ['weak', '😐', 'They told me why']] },
};

/** What each answer does: go on, or insert an extra mission that adapts the path to what happened. */
export function choose(s: SolveState, o: Outcome): SolveState {
  const n = clone(s);
  const k = kind(n);
  const go = () => { if (isLast(n)) n.done = true; else n.pi += 1; };
  switch (k) {
    case 'share': if (o === 'ok') go(); else insertAfter(n, o === 'weak' ? 'share2' : 'rethink'); break;
    case 'share2': if (o === 'ok') go(); else insertAfter(n, 'rethink'); break;
    case 'talk': if (o === 'ok') go(); else insertAfter(n, o === 'weak' ? 'talk2' : 'pivot'); break;
    case 'talk2': if (o === 'ok') go(); else insertAfter(n, 'pivot'); break;
    case 'pivot':
      if (o === 'again') {
        const i = n.plan.indexOf('test');
        if (i >= 0) { n.pi = i; } else insertAfter(n, 'test2');
      } else go();
      break;
    case 'ask10': if (o === 'bad') insertAfter(n, 'pivot'); else go(); break;
    case 'try': if (o === 'ok') go(); else insertAfter(n, o === 'weak' ? 'fixfirst' : 'pivot'); break;
    case 'sell': if (o === 'ok') go(); else insertAfter(n, 'sell2'); break;
    default: go();
  }
  return n;
}

/** Accept the Oasis plan: save it, fill in idea, name, price and first things to get, drop two missions. */
export function acceptKit(s: SolveState, kit: Kit): SolveState {
  const n = clone(s);
  n.kit = kit;
  n.venture = { ...n.venture, name: kit.name, price: kit.price, cost: kit.cost };
  n.needs = kit.needs.map((label) => ({ label, cost: 0 }));
  n.plan = dropFilled(n.plan);
  n.pi = Math.min(n.pi + 1, n.plan.length - 1);
  return n;
}

export type TestResult = 'wait' | 'go' | 'more' | 'pivot';

/** The Test mission decides by itself from the taps: 3 yes of the first 5 is a go. */
export function testResult(s: SolveState, round2 = false): TestResult {
  const n = s.talks.length;
  const yes = yesTalks(s);
  if (n < 3) return 'wait';
  if (yes >= 3) return 'go';
  if (round2 || n >= 8) return yes >= 2 ? 'go' : 'pivot';
  if (n < 5 && yes + (5 - n) >= 3) return 'wait';
  return yes === 0 ? 'pivot' : 'more';
}

/** Apply the Test result: go on, ask 5 more, or pause and rethink. */
export function decideTest(s: SolveState): SolveState {
  const n = clone(s);
  const k = kind(n);
  const r = testResult(n, k === 'test2');
  const go = () => { if (isLast(n)) n.done = true; else n.pi += 1; };
  if (r === 'go') go();
  else if (r === 'more') insertAfter(n, 'test2');
  else if (r === 'pivot') insertAfter(n, 'pivot');
  return n;
}

/** Nobody replied yet: share again in one more group. */
export function noReplies(s: SolveState): SolveState {
  const n = clone(s);
  insertAfter(n, 'share2');
  return n;
}

export const yesTalks = (s: SolveState) => s.talks.filter((t) => t === 'yes').length;

/** A simple 0-100 score of how real the problem looks from what the person has heard. */
export function realityScore(s: SolveState): number {
  const meToo = Math.min(40, s.metoo * 8);
  const talks = Math.min(50, yesTalks(s) * 12 + s.talks.filter((t) => t === 'maybe').length * 4);
  const ask = Math.min(30, s.yes10 * 3);
  return Math.min(100, meToo + talks + ask);
}

export function realityLabel(score: number): { emoji: string; text: string; weak: boolean } {
  if (score < 30) return { emoji: '🌫️', text: 'Not clear yet', weak: true };
  if (score < 50) return { emoji: '🌱', text: 'Needs more proof', weak: true };
  if (score < 75) return { emoji: '🌿', text: 'Promising', weak: false };
  return { emoji: '🌳', text: 'Strong', weak: false };
}

export const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);
export const money = (n: number) => 'RWF ' + n.toLocaleString('en-US');
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export type { Kit, ProblemModel };

/** The numbers Oasis needs to coach this step. No private notes leave the device. */
export function coachContext(s: SolveState, p: Problem): import('@/brain/coach').CoachContext {
  const c = (x: Pay) => s.talks.filter((t) => t === x).length;
  return {
    step: kind(s), mode: problemModel(p).mode, metoo: s.metoo,
    talks: { yes: c('yes'), maybe: c('maybe'), no: c('no') },
    yes10: s.yes10, tried: s.tried, sales: s.sales.length, sold: sum(s.sales), spent: sum(s.expenses),
    price: s.venture.price, score: realityScore(s),
  };
}
