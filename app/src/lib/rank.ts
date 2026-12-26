import type { StoredProblem } from './problems';

/** What "For you" knows about the person: their topics and area, which posts they already saw, and the time now. */
export interface RankCtx { topics: string[]; area?: string; seen: Record<string, number>; now: number }

/** A post scrolled past at least this long ago counts as seen. A quick reload never shuffles the feed. */
export const SEEN_AFTER = 30 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

/**
 * How high a post sits in "For you": new posts first (the lift fades over about a week), then a topic the person
 * follows and their own area, and posts they already saw drop lower. Only the person's own choices on this phone.
 */
export function score(p: Pick<StoredProblem, 'id' | 'at' | 'category' | 'area'>, c: RankCtx): number {
  let s = 4 * Math.exp(-Math.max(0, c.now - p.at) / DAY / 7);
  if (p.category && c.topics.includes(p.category)) s += 3;
  const area = c.area?.trim().toLowerCase();
  if (area && p.area?.toLowerCase().includes(area)) s += 2;
  const seen = c.seen[p.id];
  if (seen && c.now - seen >= SEEN_AFTER) s -= 5;
  return s;
}

/** "For you" order. Posts with the same score keep the order they came in. */
export function rankForYou<T extends Pick<StoredProblem, 'id' | 'at' | 'category' | 'area'>>(posts: T[], c: RankCtx): T[] {
  return posts.map((p, i) => ({ p, i, s: score(p, c) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.p);
}

/** Posts this phone has shown: id -> first time it was half on screen for a second (lib/seen.ts writes it). */
export const SEEN_KEY = 'echo:seen';
export function loadSeen(): Record<string, number> {
  try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
