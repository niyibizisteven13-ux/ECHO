import { effectiveOrigin, problemConfidence, statusOf } from '@/evidence/score';
import type { Evidence, Frequency } from '@/evidence/types';
import type { StoredProblem } from '@/lib/problems';

const FREQ: Record<Frequency, string> = { daily: 'every day', weekly: 'every week', monthly: 'every month', rare: 'rarely', unknown: '' };
const STATUS: Record<string, string> = { REPORTED: 'Reported', 'EARLY EVIDENCE': 'Early evidence', CONFIRMED: 'Confirmed', 'STRONG EVIDENCE': 'Strong evidence' };

export interface StoryKit {
  headline: string;
  status: string;
  facts: string[];
  quote?: string;
  cautions: string[];
  citation: string;
  /** Sample data must never be published. */
  publishable: boolean;
}

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * What a journalist or researcher needs from one post: the numbers, the words, what to be careful about,
 * and a line to cite. Only public data: no names, no phone numbers.
 */
export function storyKit(p: StoredProblem, e: Evidence, url: string, now: number): StoryKit {
  const origin = p.origin ?? 'community';
  const status = STATUS[statusOf(problemConfidence(e, origin))];
  const facts = [
    `${e.affected} ${e.affected === 1 ? 'person says' : 'people say'} they have this problem`,
    e.interviews ? `${e.interviews} interviews logged` : '',
    e.wouldPay ? `${e.wouldPay} would pay for a fix` : '',
    FREQ[e.frequency] ? `It happens ${FREQ[e.frequency]}` : '',
    e.alternative ? `What people do today: ${e.alternative}` : '',
  ].filter(Boolean);
  const cautions = [
    'Reports are self-reported on Tornship, not a random survey.',
    p.sample ? 'Sample data made for the demo. Do not publish.' : '',
    effectiveOrigin(origin, e) === 'community' ? 'Not yet confirmed by people who have it.' : '',
    e.sources ? '' : 'No outside source attached yet.',
    'Confirm with the people affected before you publish.',
  ].filter(Boolean);
  const where = p.area ? ` (${p.area})` : '';
  return {
    headline: p.title,
    status,
    facts,
    quote: p.quote,
    cautions,
    citation: `Tornship community reports, "${p.title}"${where}: ${e.affected} affected, status ${status.toLowerCase()}, as of ${day(now)}. ${url}`,
    publishable: !p.sample,
  };
}

/** The whole kit as plain text, for copying. */
export const kitText = (k: StoryKit) =>
  [k.headline, `Status: ${k.status}`, ...k.facts.map((f) => `- ${f}`), k.quote ? `Quote (anonymous): "${k.quote}"` : '', 'Careful:', ...k.cautions.map((c) => `- ${c}`), `Cite: ${k.citation}`].filter(Boolean).join('\n');

const COLS = ['id', 'title', 'area', 'topic', 'origin', 'sample', 'affected', 'interviews', 'would_test', 'would_pay', 'frequency', 'status', 'reported_on'] as const;
const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** Public numbers for many posts as CSV, for researchers. No names, quotes or anything private. */
export function toCsv(rows: Array<{ p: StoredProblem; e: Evidence }>): string {
  const lines = rows.map(({ p, e }) => {
    const origin = p.origin ?? 'community';
    return [p.id, p.title, p.area ?? '', p.category ?? '', origin, p.sample ? 'yes' : 'no', e.affected, e.interviews, e.wouldTest, e.wouldPay, e.frequency,
      STATUS[statusOf(problemConfidence(e, origin))], p.at > 1e11 ? day(p.at) : ''].map(cell).join(',');
  });
  return [COLS.join(','), ...lines].join('\n');
}
