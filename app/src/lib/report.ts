import { triage } from '@/brain/triage';
import { emptyEvidence } from '@/evidence/types';
import { hasPhone } from '@/lib/privacy';
import type { Category, StoredProblem } from './problems';

/** An emoji for each topic, used as the big picture on every screen. */
export const CAT_EMOJI: Record<Category, string> = {
  food: '🍅', transport: '🛵', water: '💧', education: '📚', money: '💵', energy: '⚡', work: '🧰', other: '📌',
};

const WORDS: Array<[Category, RegExp]> = [
  ['water', /\b(water|tap|well|borehole|toilet|sanitation|drain|flood)/i],
  ['transport', /\b(moto|bus|taxi|road|transport|fuel|ride|traffic|bike)/i],
  ['food', /\b(food|tomato|maize|farm|harvest|market|crop|milk|vegetable|fruit|spoil)/i],
  ['education', /\b(school|student|campus|teacher|class|exam|print|book|university|fees)/i],
  ['money', /\b(money|loan|save|saving|bank|cash|debt|price|pay|mobile money)/i],
  ['energy', /\b(power|electric|light|solar|charcoal|gas|energy|blackout)/i],
  ['work', /\b(job|work|employ|hire|skill|salary|business|shop)/i],
];

/** Oasis picks the topic from the words, so the person never has to. */
export function guessCategory(text: string): Category {
  return WORDS.find(([, r]) => r.test(text))?.[0] ?? 'other';
}

export interface ReportInput { text: string; area?: string; saw?: boolean; showName?: boolean }
export type ReportResult = { ok: true; post: StoredProblem } | { ok: false; message: string };

/** Turn one sentence into a post. Blocks phone numbers and emergencies; Oasis fills in the rest. */
export function makeReport(i: ReportInput, now = Date.now()): ReportResult {
  const text = i.text.trim();
  if (hasPhone(`${text} ${i.area ?? ''}`)) return { ok: false, message: 'Remove the phone number.' };
  const t = triage({ title: text.split(/(?<=[.!?])\s/)[0], body: text, area: i.area });
  if (!t.ok) return { ok: false, message: t.block === 'too_short' ? 'Say a bit more.' : t.message };
  const title = t.problem.title.slice(0, 120);
  const rest = text.length > title.length ? text.slice(title.length).trim() : '';
  return {
    ok: true,
    post: {
      id: 'p' + now.toString(36), at: now, title, quote: rest.slice(0, 240) || undefined,
      area: (i.area ?? '').trim().slice(0, 40) || undefined, category: guessCategory(text), anon: !i.showName,
      origin: i.saw ? 'community' : 'direct', evidence: { ...emptyEvidence(), affected: i.saw ? 0 : 1 },
    },
  };
}
