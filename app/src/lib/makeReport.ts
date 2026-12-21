/**
 * Turn the words of a new post into a stored post. Kept apart from report.ts so the topic guess and emojis
 * stay light on every screen; Post loads this only when the person taps Share.
 */
import { triage } from '@/brain/triage';
import { emptyEvidence } from '@/evidence/types';
import { hasPhone } from '@/lib/privacy';
import type { StoredProblem } from './problems';
import { guessCategory } from './report';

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
