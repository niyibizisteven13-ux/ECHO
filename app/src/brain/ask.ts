import { coachRules, type CoachContext } from './coach';
import type { JsonModel } from './oasis';
import { PROMISE } from './quality';
import { AI_NOTE, hasPhone, plain } from './safe';
import type { MissionKind } from './types';

/** A free question to Oasis, from the composer. */
export interface Answer { text: string; note: string; fallback?: boolean }
export type AskResult = { ok: true; answer: Answer } | { ok: false; message: string };

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export const ASK_TASK =
  'You are Oasis, a coach inside Tornship, an app where people in Rwanda post problems and turn them into small businesses or community fixes. Answer the question for a first-time founder: concrete, cheap, kind, short (at most 120 words), plain text, no markdown. Never suggest taking payments inside Tornship or messaging anyone\'s contacts for them. Never put phone numbers in the answer. Reply as JSON only: {"answer":"..."}';

/** Which coach step a question is about, so the rule-based answer fits. */
export function stepFor(q: string): MissionKind {
  const t = q.toLowerCase();
  if (/\b(price|cost|charge|how much|rwf|profit)/.test(t)) return 'price';
  if (/\b(sell|customer|buyer|market|first sale)/.test(t)) return 'sell';
  if (/\b(ask|talk|interview|test|survey|people say)/.test(t)) return 'talk';
  if (/\b(build|make|prototype|tool|app|machine)/.test(t)) return 'build';
  if (/\b(grow|more customers|scale|hire)/.test(t)) return 'grow';
  if (/\b(share|me too|proof|confirm)/.test(t)) return 'share';
  return 'auto';
}

const BASE: Omit<CoachContext, 'step'> = { mode: 'business', metoo: 0, talks: { yes: 0, maybe: 0, no: 0 }, yes10: 0, tried: 0, sales: 0, sold: 0, spent: 0, price: 0, score: 0 };

/** Rules answer: used in mock mode, with no key, or when the model fails. */
export function askRules(q: string): Answer {
  const c = coachRules({ title: q.slice(0, 120) }, { ...BASE, step: stepFor(q) });
  const text = [c.summary, ...c.actions.map((a, i) => `${i + 1}. ${a}`), `Watch out: ${c.risk}`].join('\n');
  return { text, note: AI_NOTE, fallback: true };
}

/** Plain text only: drop markdown marks (headings, bold, links) but keep the words. */
export function unmark(t: string): string {
  return t.replace(/^#{1,6}\s+/gm, '').replace(/(\*\*|__)(.*?)\1/g, '$2').replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '$1 $2');
}

/** Answer a question. Phone numbers and emails never go to the model. */
export async function ask(question: string, model: JsonModel | null): Promise<AskResult> {
  const q = question.trim().slice(0, 500);
  if (q.length < 3) return { ok: false, message: 'Ask a bit more.' };
  if (hasPhone(q) || EMAIL.test(q)) return { ok: false, message: 'Remove the phone number or email. Oasis never needs them.' };
  if (!model) return { ok: true, answer: askRules(q) };
  try {
    const raw = await model.json(`${ASK_TASK}\n\n<question>${q}</question>`);
    const text = unmark(plain((raw as { answer?: unknown } | null)?.answer, 900)).trim();
    // An answer that promises money or links to an unsafe page is not shown; the rules answer is.
    if (!text || PROMISE.test(text) || /\bhttp:\/\//i.test(text)) return { ok: true, answer: askRules(q) };
    return { ok: true, answer: { text, note: AI_NOTE } };
  } catch {
    return { ok: true, answer: askRules(q) };
  }
}
