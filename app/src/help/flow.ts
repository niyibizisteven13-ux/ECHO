/**
 * Paid help, step by step. Pure functions: each takes a request and returns the next one or a short reason.
 *
 *   asked -> priced -> paid -> delivered -> done
 *     \-------\-> declined        \--------\-> refunded
 *
 * Who can do what is checked here for the app and again in the database (0004_paid_help.sql).
 * "paid" and "refunded" only come from the payment company's confirmation, never from a tap.
 */
import { hasPhone } from '@/lib/privacy';
import { priceError, split } from './money';

export type HelpStatus = 'asked' | 'priced' | 'paid' | 'delivered' | 'done' | 'declined' | 'refunded';
export type Side = 'solver' | 'helper' | 'oasis';
export type Via = 'app' | 'whatsapp' | 'email';

export interface HelpMsg { id: string; from: Side; text: string; at: number; via: Via }

export interface HelpRequest {
  id: string;
  postId: string;
  title: string;
  helperId: string;
  helperName: string;
  helperVerified: boolean;
  /** Sample helpers answer by themselves so the flow can be tried. Always labelled Sample. */
  sample?: boolean;
  ask: string;
  status: HelpStatus;
  price?: number;
  fee?: number;
  payout?: number;
  payRef?: string;
  /** True until a real payment company is connected. */
  practice: boolean;
  msgs: HelpMsg[];
  at: number;
  updated: number;
}

export type Step = { ok: true; req: HelpRequest } | { ok: false; message: string };
const no = (message: string): Step => ({ ok: false, message });

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const LINK = /\bhttps?:\/\/\S+/gi;

/** Words for the chat: no phone numbers or emails (the bot passes messages, so nobody needs them), https links only. */
export function checkText(text: string, min = 1): string | null {
  const t = text.trim();
  if (t.length < min) return min > 1 ? 'Say a bit more.' : 'Type a message.';
  if (t.length > 500) return 'Keep it under 500 letters.';
  if (hasPhone(t)) return 'No phone numbers. Tornship passes messages for you.';
  if (EMAIL.test(t)) return 'No emails. Tornship passes messages for you.';
  if ((t.match(LINK) ?? []).some((u) => !u.toLowerCase().startsWith('https://'))) return 'Links must start with https://';
  return null;
}

const msg = (from: Side, text: string, at: number, via: Via = 'app'): HelpMsg => ({ id: `${at}-${Math.random().toString(36).slice(2, 7)}`, from, text: text.trim(), at, via });

export function newRequest(
  i: { postId: string; title: string; helper: { id: string; name: string; verified: boolean; sample?: boolean }; ask: string },
  now: number, id = `h-${now.toString(36)}`,
): Step {
  const bad = checkText(i.ask, 8);
  if (bad) return no(bad);
  return { ok: true, req: {
    id, postId: i.postId, title: i.title.slice(0, 160), helperId: i.helper.id, helperName: i.helper.name, helperVerified: i.helper.verified,
    sample: i.helper.sample || undefined, ask: i.ask.trim(), status: 'asked', practice: true, msgs: [msg('solver', i.ask, now)], at: now, updated: now,
  } };
}

/** Helper sets the price. */
export function setPrice(r: HelpRequest, price: number, now: number): Step {
  if (r.status !== 'asked') return no('Price is already set.');
  const bad = priceError(price);
  if (bad) return no(bad);
  const s = split(price);
  return { ok: true, req: { ...r, status: 'priced', price: s.price, fee: s.fee, payout: s.payout, updated: now } };
}

/** Either side can stop before money moves. */
export function decline(r: HelpRequest, now: number): Step {
  if (r.status !== 'asked' && r.status !== 'priced') return no('Too late to cancel. Ask for a refund.');
  return { ok: true, req: { ...r, status: 'declined', updated: now } };
}

/** Only after the payment company confirms (or the practice payment in this version). */
export function markPaid(r: HelpRequest, ref: string, practice: boolean, now: number): Step {
  if (r.status !== 'priced' || !r.price) return no('Nothing to pay yet.');
  if (!ref) return no('No payment reference.');
  return { ok: true, req: { ...r, status: 'paid', payRef: ref, practice, updated: now } };
}

/** Helper says the work is done. */
export function deliver(r: HelpRequest, note: string, now: number): Step {
  if (r.status !== 'paid') return no('Not paid yet.');
  const bad = note.trim() ? checkText(note) : null;
  if (bad) return no(bad);
  const msgs = note.trim() ? [...r.msgs, msg('helper', note, now)] : r.msgs;
  return { ok: true, req: { ...r, status: 'delivered', msgs, updated: now } };
}

/** Solver confirms. The helper's payout becomes due. */
export function confirm(r: HelpRequest, now: number): Step {
  if (r.status !== 'delivered') return no('Nothing to confirm yet.');
  return { ok: true, req: { ...r, status: 'done', updated: now } };
}

/** Money goes back to the solver (from the payment company, after a problem is reviewed). */
export function refund(r: HelpRequest, now: number): Step {
  if (r.status !== 'paid' && r.status !== 'delivered') return no('Nothing to refund.');
  return { ok: true, req: { ...r, status: 'refunded', updated: now } };
}

export const isOpen = (r: HelpRequest) => r.status !== 'done' && r.status !== 'declined' && r.status !== 'refunded';

/** Add a chat message from either side, from the app, WhatsApp or email. */
export function say(r: HelpRequest, from: Side, text: string, now: number, via: Via = 'app'): Step {
  if (!isOpen(r)) return no('This chat is closed.');
  const bad = checkText(text);
  if (bad) return no(bad);
  return { ok: true, req: { ...r, msgs: [...r.msgs, msg(from, text, now, via)], updated: now } };
}

/** Who acts next, for the one big button. */
export function nextUp(r: HelpRequest): Side | null {
  return r.status === 'asked' || r.status === 'paid' ? 'helper' : r.status === 'priced' || r.status === 'delivered' ? 'solver' : null;
}
