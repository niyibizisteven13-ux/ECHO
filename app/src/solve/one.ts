/**
 * "One thing" screens. For every step Oasis prepares everything (message, price, prompt, counting, decisions)
 * and the person does ONE thing: tap one button, or tap what happened. Words are capped at 4 per title.
 */
import { buildAsk, buildLinks, encodeBrief, normBrief } from '@/brain/connector';
import type { Problem } from '@/brain/types';
import {
  acceptKit, choose, decideTest, kind, money, noReplies, realityScore, sum, testResult, yesTalks,
  type Pay, type SolveState,
} from './engine';

export type ActionKind = 'whatsapp' | 'claude';
export interface Action { kind: ActionKind; label: string; text: string }
export type AnswerId = 'yes' | 'maybe' | 'no' | 'ok' | 'none' | 'again' | 'keep' | 'sale' | 'nosale' | 'works' | 'confused' | 'next';
export interface Answer { id: AnswerId; icon: string; label: string; count?: number }
/** A small tick showing something Oasis already did for the person. */
export interface Done { icon: string; label: string; sheet?: 'plan'; /** Opens something Oasis prepared, like a ready build prompt. */ href?: string }

export interface Step {
  icon: string;
  title: string;
  /** The single thing to tap first, prepared by Oasis. */
  action?: Action;
  /** Then: what happened. One tap each. */
  answers: Answer[];
  /** A quiet extra, for when nothing happened yet. */
  quiet?: { id: 'noreply'; label: string };
  oasis: Done[];
  /** Oasis is working; nothing for the person to do. */
  wait?: boolean;
}

const words = (t: string) => t.trim().split(/\s+/).length;

/** The ready prompt Oasis writes so Claude builds the first version (order page, share message, order sheet). */
/** The Echo code for the Build step: only the public plan (title, fix, name, price, place). */
export function buildCode(s: SolveState, p: Problem): string {
  const kit = s.kit, v = s.venture;
  const b = normBrief({ title: p.title, fix: kit?.idea.title, how: kit?.idea.how, name: v.name || kit?.name, price: v.price, place: p.area, community: !v.price && kit?.price === 0 });
  return b ? encodeBrief(b) : '';
}

/** What Build puts in Claude or ChatGPT: "Use the Echo connector to build this: E1.…". Building happens only through the connector. */
export function buildPrompt(s: SolveState, p: Problem): string {
  return buildAsk(buildCode(s, p));
}

const buildTicks = (s: SolveState, p: Problem): Done[] => {
  const l = buildLinks(buildCode(s, p));
  return [{ icon: '🛠️', label: 'Build in Claude', href: l.claude }, { icon: '🛠️', label: 'Build in ChatGPT', href: l.chatgpt }];
};

export function oneStep(s: SolveState, p: Problem): Step {
  const k = kind(s);
  const kit = s.kit;
  const v = s.venture;
  const say = kit?.say ?? `I want to fix this: ${p.title}. Do you have this problem too? Reply YES or NO.`;
  const plan: Done[] = kit ? [{ icon: '✨', label: 'Plan', sheet: 'plan' }] : [];
  const msg: Done = { icon: '✍️', label: 'Message' };
  const c = (x: Pay) => s.talks.filter((t) => t === x).length;
  const pay: Answer[] = [
    { id: 'yes', icon: '😍', label: 'Yes', count: c('yes') },
    { id: 'maybe', icon: '🤔', label: 'Maybe', count: c('maybe') },
    { id: 'no', icon: '🙅', label: 'No', count: c('no') },
  ];
  const next: Answer[] = [{ id: 'next', icon: '✅', label: 'Done' }];
  const wa = (text: string, label = 'Send'): Action => ({ kind: 'whatsapp', label, text });

  if (s.done) return { icon: '🎉', title: 'All done', answers: [], oasis: [...plan, { icon: '📅', label: 'Mondays' }] };

  switch (k) {
    case 'auto':
      return { icon: '✨', title: 'Oasis is planning', answers: [], oasis: [], wait: true };
    case 'test': case 'test2':
      return {
        icon: '💬', title: k === 'test2' ? 'Send 5 more' : 'Send to 5 people', action: wa(say), answers: pay,
        quiet: s.talks.length === 0 ? { id: 'noreply', label: 'No replies' } : undefined,
        oasis: [...plan, msg],
      };
    case 'share': case 'share2':
      return { icon: '📣', title: 'Post in 1 group', action: wa(say, 'Post'), answers: [{ id: 'ok', icon: '🙋', label: 'Replies' }, { id: 'none', icon: '😶', label: 'None' }], oasis: [...plan, msg] };
    case 'rethink':
      return { icon: '👂', title: 'Ask what is hard', action: wa('What is the hardest part of this for you?', 'Ask'), answers: [{ id: 'ok', icon: '💡', label: 'Got it' }, { id: 'none', icon: '🤷', label: 'Not yet' }], oasis: [msg] };
    case 'talk': case 'talk2':
      return { icon: '🗣️', title: k === 'talk2' ? 'Ask 5 more' : 'Ask 5 people', action: wa('1. What do you do about this today? 2. Would you pay to fix it?', 'Ask'), answers: pay, oasis: [msg, { icon: '🧮', label: `${yesTalks(s)} yes` }] };
    case 'pivot':
      return { icon: '🤔', title: 'Not proven yet', answers: [{ id: 'again', icon: '🔁', label: 'Ask more' }, { id: 'keep', icon: '➡️', label: 'Keep going' }], oasis: [{ icon: '🧮', label: `${yesTalks(s)} yes` }] };
    case 'verdict':
      return { icon: '🎯', title: `Score ${realityScore(s)}`, answers: next, oasis: [{ icon: '🧮', label: 'Scored' }] };
    case 'idea': case 'name':
      return { icon: '💡', title: kit ? kit.name || 'Idea ready' : 'Idea ready', answers: next, oasis: plan };
    case 'ask10':
      return { icon: '🙋', title: 'Ask 10 to pay', action: wa(`Would you pay ${v.price ? money(v.price) : 'a small amount'} for this? ${p.title}\nReply YES or NO.`, 'Ask'), answers: [{ id: 'yes', icon: '😍', label: 'Yes', count: s.yes10 }, { id: 'next', icon: '✅', label: 'Done' }], oasis: [msg] };
    case 'need':
      return { icon: '🛠️', title: 'Get ' + (s.needs.slice(0, 2).map((n) => n.label).join(', ') || 'your tools'), answers: [{ id: 'ok', icon: '✅', label: 'Got them' }], oasis: [...plan, { icon: '📝', label: 'List' }] };
    case 'build':
      return { icon: '🛠️', title: v.price ? 'Build it' : 'Do the fix', action: { kind: 'claude', label: 'Build with Claude', text: buildPrompt(s, p) }, answers: [{ id: 'ok', icon: '✅', label: 'Ready' }], oasis: [...plan, buildTicks(s, p)[1], { icon: '🔗', label: 'Connect Tornship', href: '/connect' }] };
    case 'try':
      return { icon: '🧪', title: '3 people try it', answers: [{ id: 'works', icon: '😍', label: 'Works', count: s.tried }, { id: 'confused', icon: '😕', label: 'Confused' }], oasis: [] };
    case 'fixfirst':
      return { icon: '🔧', title: 'Fix the confusing part', answers: [{ id: 'ok', icon: '✅', label: 'Fixed' }], oasis: [] };
    case 'price':
      return { icon: '🏷️', title: money(v.price || 1000), answers: [{ id: 'ok', icon: '✅', label: 'OK' }], oasis: [{ icon: '🧮', label: 'Priced' }] };
    case 'sell': case 'sell2': {
      const t = `Now open: ${v.name || p.title}${v.price ? ' · ' + money(v.price) : ''}. Reply to order.`;
      // Oasis already prepared the build: Build in Claude / ChatGPT sit in the ticks (through the Echo connector), so Build is no longer a step of its own.
      return { icon: '💰', title: k === 'sell2' ? 'Try again' : 'Make 1 sale', action: wa(t), answers: [{ id: 'sale', icon: '💰', label: 'Sold', count: s.sales.length }, { id: 'nosale', icon: '😐', label: 'Not yet' }],
        oasis: [...plan, msg, ...(v.price ? [{ icon: '🏷️', label: money(v.price) }] : []), ...buildTicks(s, p)] };
    }
    case 'earn': {
      const left = sum(s.sales) - sum(s.expenses);
      return { icon: '📈', title: `${left < 0 ? '−' : ''}${money(Math.abs(left))} left`, answers: next, oasis: [{ icon: '🧮', label: 'Counted' }] };
    }
    case 'fix':
      return { icon: '🔧', title: 'Ask what to fix', action: wa('What is the one thing we should fix?', 'Ask'), answers: next, oasis: [msg] };
    case 'grow':
      return { icon: '🚀', title: 'Bring 1 more each', action: wa(`Thank you for buying from ${v.name || 'us'}! Do you know one person who needs this too? Send them this message.`), answers: [{ id: 'ok', icon: '✅', label: 'Done' }], oasis: [msg, { icon: '📅', label: 'Mondays' }] };
  }
}

/** Apply one tap. Oasis decides what comes next: no "I did it", no "What happened?" screens. */
export function answer(s: SolveState, id: AnswerId): SolveState {
  const k = kind(s);
  const add = (p: Pay) => ({ ...s, talks: [...s.talks, p] });
  if (k === 'test' || k === 'test2') {
    if (id !== 'yes' && id !== 'maybe' && id !== 'no') return s;
    const n = add(id);
    return testResult(n, k === 'test2') === 'wait' ? n : decideTest(n);
  }
  if (k === 'talk' || k === 'talk2') {
    if (id !== 'yes' && id !== 'maybe' && id !== 'no') return s;
    const n = add(id);
    if (n.talks.length < 5) return n;
    const yes = yesTalks(n);
    return choose(n, yes >= 3 ? 'ok' : yes >= 1 ? 'weak' : 'bad');
  }
  if (k === 'ask10') {
    if (id === 'yes') { const n = { ...s, yes10: Math.min(10, s.yes10 + 1) }; return n.yes10 >= 10 ? choose(n, 'ok') : n; }
    return choose(s, s.yes10 >= 3 ? 'ok' : 'bad');
  }
  if (k === 'try') {
    if (id === 'works') { const n = { ...s, tried: s.tried + 1 }; return n.tried >= 3 ? choose(n, 'ok') : n; }
    return choose(s, 'weak');
  }
  if (k === 'sell' || k === 'sell2') {
    if (id === 'sale') return choose({ ...s, sales: [...s.sales, s.venture.price || 0] }, 'ok');
    return choose(s, 'weak');
  }
  if (k === 'share' || k === 'share2' || k === 'rethink') return choose(s, id === 'ok' ? 'ok' : 'weak');
  if (k === 'pivot') return choose(s, id === 'again' ? 'again' : 'keep');
  if (k === 'price' && !s.venture.price) return choose({ ...s, venture: { ...s.venture, price: 1000 } }, 'ok');
  return choose(s, 'ok');
}

/** "No replies yet": Oasis adds one more group to post in. */
export const quiet = (s: SolveState) => noReplies(s);

/** Oasis accepts its own plan; the person can open it from the ticks. */
export const autoPlan = acceptKit;

export const titleWords = words;

/**
 * The person told Oasis what happened in plain words ("3 said yes, 1 no", "sold 2 at 500").
 * Add it in one go and let Oasis decide the next step, as if each answer had been tapped.
 */
export function applyResult(s: SolveState, r: { yes: number; maybe: number; no: number; sold: number; price: number }): SolveState {
  let n = s;
  const k = kind(n);
  if (k === 'test' || k === 'test2' || k === 'talk' || k === 'talk2') {
    const taps: AnswerId[] = [...Array<AnswerId>(r.yes).fill('yes'), ...Array<AnswerId>(r.maybe).fill('maybe'), ...Array<AnswerId>(r.no).fill('no')];
    for (const id of taps) { if (kind(n) !== k) break; n = answer(n, id); }
  } else if (r.yes || r.maybe || r.no) {
    n = { ...n, talks: [...n.talks, ...Array<Pay>(r.yes).fill('yes'), ...Array<Pay>(r.maybe).fill('maybe'), ...Array<Pay>(r.no).fill('no')] };
  }
  if (r.sold) {
    const price = r.price || n.venture.price || 0;
    const sales = Array<number>(r.sold).fill(price);
    const kk = kind(n);
    n = kk === 'sell' || kk === 'sell2' ? choose({ ...n, sales: [...n.sales, ...sales] }, 'ok') : { ...n, sales: [...n.sales, ...sales] };
  }
  return n;
}
