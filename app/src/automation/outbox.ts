/**
 * The app's side of automation. When something happens (a post, a plan, test answers, a sale, being stuck),
 * Oasis plans the messages it would send with the same rules as the server (quiet hours, one nudge a day,
 * the WhatsApp 24-hour window, STOP) and shows each one as "might be sent as". Practice only: nothing leaves
 * the phone until WhatsApp and email are connected on the server.
 */
import { kind, sum, testResult, yesTalks, type SolveState } from '@/solve/engine';
import type { Problem } from '@/brain/types';
import { STOP_FOOTER, kigaliHour } from './policy';
import { planActions } from './rules';
import { render } from './templates';
import type { Channel, Contact, EchoEvent, Template } from './types';

export interface OutMsg {
  id: string;
  postId: string;
  title: string;
  channel: Channel;
  template: Template;
  text: string;
  sendAt: number;
  /** WhatsApp outside the 24-hour window: an approved template is used. */
  template24h?: boolean;
  /** When Oasis planned it. */
  added: number;
  /** Counts toward the one-nudge-a-day limit. */
  nudge?: boolean;
}

/** A pretend contact that opted in to WhatsApp and email, so the preview shows every channel. Nothing is sent. */
export const PREVIEW_CONTACT: Contact = {
  id: 'preview', optedOut: false,
  channels: { whatsapp: { to: '', optedIn: true }, email: { to: '', optedIn: true } },
};

const say = (p: Problem, s?: SolveState) => s?.kit?.say ?? `I want to fix this: ${p.title}. Do you have this problem too? Reply YES or NO.`;
const fix = (s?: SolveState) => s?.kit?.idea.title ?? 'find 5 people who have it';

/** Events for a new post. */
export function postEvents(id: string, p: Problem, now: number): EchoEvent[] {
  return [{ type: 'problem.sent', postId: id, at: now, payload: { fix: fix(), say: say(p) } }];
}

const pivots = (s: SolveState) => s.plan.filter((k) => k === 'pivot').length;

/** Compare the Solve path before and after one tap, and name what happened. Pure, so it is easy to test. */
export function solveEvents(id: string, p: Problem, a: SolveState, b: SolveState, now: number): EchoEvent[] {
  const ev: EchoEvent[] = [];
  const e = (type: EchoEvent['type'], payload: Record<string, unknown> = {}) => ev.push({ type, postId: id, at: now, payload });
  const ka = kind(a), kb = kind(b);
  const total = b.talks.length, yes = yesTalks(b);
  if (!a.kit && b.kit) e('plan.accepted', { say: say(p, b) });
  if ((ka === 'test' || ka === 'test2') && kb === 'share2' && !a.plan.includes('share2')) e('test.noreplies', { say: say(p, b) });
  if ((ka === 'test' || ka === 'test2') && b.talks.length > a.talks.length && testResult(a, ka === 'test2') === 'wait' && ka !== kb) {
    const r = testResult(b, ka === 'test2');
    if (r === 'go') e('test.go', { yes, total, link: 'https://claude.ai/new', price: b.venture.price ? `RWF ${b.venture.price.toLocaleString('en-US')}` : 'your price' });
    if (r === 'more') e('test.more', { yes, total });
    if (r === 'pivot') e('test.pivot', { yes, total });
  }
  if (ka === 'build' && kb !== 'build') e('build.ready', { price: b.venture.price ? `RWF ${b.venture.price.toLocaleString('en-US')}` : 'your price' });
  if (a.sales.length === 0 && b.sales.length === 1) e('sale.first', { name: b.venture.name || p.title });
  if (pivots(b) >= 2 && pivots(a) < 2) e('stuck', { title: p.title, who: b.kit?.who ?? '', yes, total, fix: fix(b), stuck: 'Test answers stay weak' });
  if (!a.done && b.done) {
    const left = sum(b.sales) - sum(b.expenses);
    e('weekly', { sales: b.sales.length, left: `RWF ${left.toLocaleString('en-US')}`, action: 'ask each customer to bring one more person' });
  }
  return ev;
}

/** Plan the messages for some events, exactly as the server would, and render their text. */
export function planMessages(events: EchoEvent[], title: string, now: number, lastNudgeAt?: number): OutMsg[] {
  const out: OutMsg[] = [];
  let nudgeAt = lastNudgeAt;
  for (const ev of events) {
    const acts = planActions(ev, { ...PREVIEW_CONTACT, lastNudgeAt: nudgeAt }, now);
    for (const a of acts) {
      const body = render(a.template, a.vars);
      out.push({
        id: `${ev.postId}:${ev.type}:${a.channel}:${a.sendAt}`, postId: ev.postId, title, channel: a.channel, template: a.template,
        text: a.channel === 'whatsapp' ? `${body}\n\n${STOP_FOOTER}` : a.channel === 'email' ? `${body}\n\nTo stop these emails, reply STOP.` : body,
        sendAt: a.sendAt, template24h: a.needsTemplate || undefined, added: now, nudge: a.nudge || undefined,
      });
      if (a.nudge && a.channel !== 'inapp') nudgeAt = a.sendAt;
    }
  }
  return out;
}

/** "now", "today 14:00", "tomorrow 07:00", in Kigali time. */
export function whenText(at: number, now: number): string {
  if (at - now < 60_000) return 'now';
  const day = (ms: number) => Math.floor((ms + 2 * 3_600_000) / 86_400_000);
  const d = day(at) - day(now);
  const hm = `${String(kigaliHour(at)).padStart(2, '0')}:${String(new Date(at).getUTCMinutes()).padStart(2, '0')}`;
  return d === 0 ? `today ${hm}` : d === 1 ? `tomorrow ${hm}` : `in ${d} days, ${hm}`;
}

/* ---------- local outbox (browser only) ---------- */
const KEY = 'echo:outbox';
const NUDGE = 'echo:lastnudge';

const SEEN = 'echo:outbox:seen';
export const loadSeen = () => { try { return Number(localStorage.getItem(SEEN)) || 0; } catch { return 0; } };
export const markSeen = (now = Date.now()) => { try { localStorage.setItem(SEEN, String(now)); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ } };

export function loadOutbox(): OutMsg[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as OutMsg[]; } catch { return []; }
}

/** Add planned messages for these events to the outbox on this phone. Returns the new ones. */
export function record(events: EchoEvent[], title: string, now = Date.now()): OutMsg[] {
  if (!events.length || typeof localStorage === 'undefined') return [];
  const last = Number(localStorage.getItem(NUDGE)) || undefined;
  const msgs = planMessages(events, title, now, last);
  const box = loadOutbox();
  const ids = new Set(box.map((m) => m.id));
  const fresh = msgs.filter((m) => !ids.has(m.id));
  try {
    localStorage.setItem(KEY, JSON.stringify([...fresh, ...box].slice(0, 60)));
    const nudges = fresh.filter((m) => m.channel === 'whatsapp' && (m.nudge || m.template === 'nudge_no_replies' || m.template === 'weekly_numbers' || m.template === 'build_ready'));
    if (nudges.length) localStorage.setItem(NUDGE, String(Math.max(...nudges.map((m) => m.sendAt))));
    window.dispatchEvent(new Event('echo:change'));
  } catch { /* ignore */ }
  return fresh;
}
