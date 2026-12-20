import { emit } from '@/lib/bus';
import { hasPhone } from '@/lib/privacy';

/**
 * A contributor's quick analysis of a question someone posted: one verdict and one line.
 * Kept on this phone until posts move to the database.
 */
export type Verdict = 'real' | 'proof' | 'fix';
export const VERDICTS: Array<{ id: Verdict; e: string; t: string }> = [
  { id: 'real', e: '✅', t: 'Real problem' },
  { id: 'proof', e: '🔍', t: 'Needs proof' },
  { id: 'fix', e: '🛠', t: 'Has a fix' },
];
export const verdictLabel = (v: Verdict) => VERDICTS.find((x) => x.id === v)?.t ?? '';

export interface Analysis { by: string; verified: boolean; verdict: Verdict; text: string; at: number }
export const NOTE_MAX = 240;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;

export function checkNote(text: string): string | null {
  const t = text.trim();
  if (t.length > NOTE_MAX) return `Keep it under ${NOTE_MAX} letters.`;
  if (hasPhone(t) || EMAIL.test(t)) return 'Remove phone numbers and emails.';
  return null;
}

const KEY = (id: string) => `echo:analysis:${id}`;
export function loadAnalyses(id: string): Analysis[] {
  try { return JSON.parse(localStorage.getItem(KEY(id)) || '[]') as Analysis[]; } catch { return []; }
}
/** One analysis per contributor per post: a new one replaces their old one. */
export function saveAnalysis(id: string, a: Analysis) {
  const rest = loadAnalyses(id).filter((x) => x.by !== a.by);
  try { localStorage.setItem(KEY(id), JSON.stringify([{ ...a, text: a.text.trim() }, ...rest].slice(0, 20))); } catch { /* ignore */ }
  emit();
}
