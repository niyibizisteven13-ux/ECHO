/**
 * Safety on the phone: reporting, automatic checks before posting, and Echo's dated record of ideas.
 * The server has the real rules (0008_safety.sql): 3 different people hide a post at once, reviewers decide,
 * authors can appeal, and "copied my idea" must point to the reporter's own earlier post.
 */
import { emit } from './bus';

export type Why = 'spam' | 'scam' | 'hate' | 'violence' | 'sexual' | 'private_info' | 'false_info' | 'copied_idea' | 'other';
export const REASONS: Array<{ id: Why; label: string; hint: string }> = [
  { id: 'scam', label: 'Scam or fraud', hint: 'Asks for money first, fake jobs, fake prizes' },
  { id: 'spam', label: 'Spam', hint: 'Ads, the same post again and again' },
  { id: 'copied_idea', label: 'Copied my idea', hint: 'Your earlier post shows it was yours first' },
  { id: 'false_info', label: 'False information', hint: 'Wrong facts that can hurt people' },
  { id: 'private_info', label: 'Private information', hint: 'Someone’s phone, address, face or ID' },
  { id: 'hate', label: 'Hate or bullying', hint: 'Attacks a person or a group' },
  { id: 'violence', label: 'Violence or danger', hint: 'Threats, weapons, self-harm' },
  { id: 'sexual', label: 'Sexual content', hint: 'Nudity or sexual content' },
  { id: 'other', label: 'Something else', hint: 'Breaks the community rules' },
];
export const HIDE_AT = 3;

export interface MyReport { target: string; why: Why; original?: string; at: number; /** Hidden from my feed (after the thank-you sheet closes). */ hidden?: boolean }
const KEY = 'echo:reports';
export function loadReports(): MyReport[] {
  try { const x = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; }
}
export const reportedIds = () => new Set(loadReports().filter((r) => r.hidden).map((r) => r.target));
/** Hide a reported post from my feed. Done when the thank-you sheet closes, so the sheet stays on screen. */
export function hideReported(id: string) {
  try { localStorage.setItem(KEY, JSON.stringify(loadReports().map((r) => (r.target === id ? { ...r, hidden: true } : r)))); } catch { /* ignore */ }
  emit();
}

export type ReportResult = { ok: true } | { ok: false; message: string };
/** One report per thing. "Copied my idea" needs your own post, made before the one you report. */
export function report(target: { id: string; at: number }, why: Why, original?: { id: string; at: number }, now = Date.now()): ReportResult {
  const list = loadReports();
  if (list.some((r) => r.target === target.id)) return { ok: false, message: 'You already reported this.' };
  if (why === 'copied_idea') {
    if (!original) return { ok: false, message: 'Pick your post that shows the idea first.' };
    if (original.at >= target.at) return { ok: false, message: 'Your post must be older than this one.' };
  }
  try { localStorage.setItem(KEY, JSON.stringify([{ target: target.id, why, original: original?.id, at: now }, ...list])); } catch { return { ok: false, message: 'This phone is full.' }; }
  emit();
  return { ok: true };
}
export function undoReport(id: string) {
  try { localStorage.setItem(KEY, JSON.stringify(loadReports().filter((r) => r.target !== id))); } catch { /* ignore */ }
  emit();
}

/**
 * Automatic checks before anything is posted (posts, comments, articles). They stop the clearest scams and
 * hidden links; people still report the rest. Plain rules, no AI, so the reason is always clear.
 */
const SCAM = [
  /send (?:me )?(?:the )?money (?:first|before)/i, /double your money/i, /pay (?:a )?(?:registration|processing) fee/i,
  /you (?:have )?won (?:a|the) (?:prize|lottery)/i, /guaranteed (?:profit|returns?|income)/i, /investment.{0,20}\b\d{2,3}\s?% (?:a|per) (?:day|week)/i,
];
const SHORT = /\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|cutt\.ly|rb\.gy|shorturl\.at)\//i;
export type Check = { ok: true } | { ok: false; message: string };
export function autoCheck(text: string): Check {
  if (SCAM.some((r) => r.test(text))) return { ok: false, message: 'This looks like a scam (money first, prizes, guaranteed profit). Tornship does not allow it.' };
  if (SHORT.test(text)) return { ok: false, message: 'Short links hide where they go. Paste the full https link.' };
  if (/\bhttp:\/\//i.test(text)) return { ok: false, message: 'Links must start with https://' };
  return { ok: true };
}

/** Echo's dated record of when an idea was first posted, shown on pitches. */
export const recordLine = (at: number) =>
  `Posted ${new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' })}. Tornship keeps this date as proof the idea was yours first.`;
