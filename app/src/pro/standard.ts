/**
 * The Pro standard, like Instagram's professional account but earned by work. The server has the last word
 * (`claim_pro()` in supabase/migrations/0007_pro.sql uses the same numbers); until accounts are live the
 * phone counts what it saw and Pro is marked practice.
 */
export const PRO_BAR = { posts: 10, proven: 3, answers: 20, solved: 3, days: 30 } as const;
/** A post counts as proven when this many other people said me too. */
export const PROVEN_METOO = 5;
/** Reports from this many different people block Pro (until a reviewer clears them). */
export const REPORT_LIMIT = 3;

export interface ProStats { posts: number; proven: number; answers: number; solved: number; days: number; reports: number }
export type ProKey = keyof typeof PRO_BAR;
export interface ProItem { key: ProKey; label: string; hint: string; have: number; need: number; ok: boolean }

const TEXT: Record<ProKey, [string, string]> = {
  posts: ['Posts', 'Problems you shared'],
  proven: ['Proven', `Posts with ${PROVEN_METOO} or more me too`],
  answers: ['Answers', 'Comments on other people’s posts'],
  solved: ['Solved', 'Your problems taken to a sale or a fix'],
  days: ['Days', 'Time on Tornship'],
};

export function proItems(s: ProStats): ProItem[] {
  return (Object.keys(PRO_BAR) as ProKey[]).map((key) => {
    const need = PRO_BAR[key];
    const have = Math.max(0, Math.floor(s[key] || 0));
    return { key, label: TEXT[key][0], hint: TEXT[key][1], have, need, ok: have >= need };
  });
}

export const clean = (s: ProStats) => s.reports < REPORT_LIMIT;
export const earned = (s: ProStats) => clean(s) && proItems(s).every((i) => i.ok);

/** 0 to 1: how far along, each part weighted the same and capped, so one big number cannot carry the rest. */
export function progress(s: ProStats): number {
  const items = proItems(s);
  return items.reduce((a, i) => a + Math.min(1, i.have / i.need), 0) / items.length;
}

/** The one next thing to do, in plain words. */
export function nextStep(s: ProStats): string | null {
  if (!clean(s)) return 'Reports on your posts are being checked.';
  const i = proItems(s).filter((x) => !x.ok).sort((a, b) => a.have / a.need - b.have / b.need)[0];
  if (!i) return null;
  const left = i.need - i.have;
  switch (i.key) {
    case 'posts': return `Share ${left} more ${left === 1 ? 'problem' : 'problems'}.`;
    case 'proven': return `Get ${left} more ${left === 1 ? 'post' : 'posts'} to ${PROVEN_METOO} me too.`;
    case 'answers': return `Answer ${left} more ${left === 1 ? 'question' : 'questions'}.`;
    case 'solved': return `Take ${left} more ${left === 1 ? 'problem' : 'problems'} to a sale or a fix.`;
    case 'days': return `${left} more ${left === 1 ? 'day' : 'days'} on Tornship.`;
  }
}
