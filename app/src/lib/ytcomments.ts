/**
 * Comments from YouTube, read with YouTube's official Data API (commentThreads), so people read them inside
 * Echo without leaving. Server only, and only when the owner sets YOUTUBE_API_KEY. Plain text only.
 * Other apps (TikTok, Instagram, Facebook, X, Threads) do not let other sites read their comments without an
 * approved app, so Echo links to them there.
 */
import { clean } from './oembed';

export interface OutsideComment { by: string; text: string; likes: number; at: string }
export const YT_ID = /^[\w-]{11}$/;

export function threadsUrl(id: string, key: string, max = 20) {
  return `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&maxResults=${Math.min(100, Math.max(1, max))}&order=relevance&textFormat=plainText&videoId=${id}&key=${encodeURIComponent(key)}`;
}

/** The top comments, cleaned like every other outside text (no links, phone numbers or emails). */
export function readThreads(j: unknown): OutsideComment[] {
  const items = (j as { items?: unknown[] })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((it) => {
    const s = (it as { snippet?: { topLevelComment?: { snippet?: Record<string, unknown> } } })?.snippet?.topLevelComment?.snippet;
    if (!s) return [];
    const text = clean(s.textDisplay ?? s.textOriginal, 300);
    if (!text) return [];
    return [{ by: clean(String(s.authorDisplayName ?? '').replace(/^@/, ''), 40) || 'YouTube viewer', text, likes: Number(s.likeCount) || 0, at: typeof s.publishedAt === 'string' ? s.publishedAt : '' }];
  });
}

const cache = new Map<string, { at: number; list: OutsideComment[] }>();
/** `max` up to 100 still costs one unit: Oasis reads 100 at posting, the sheet shows 20. */
export async function fetchYouTubeComments(id: string, key = process.env.YOUTUBE_API_KEY, f: typeof fetch = fetch, max = 20): Promise<OutsideComment[] | null> {
  if (!key || !YT_ID.test(id)) return null;
  const hit = cache.get(id + ':' + max);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.list;
  try {
    const r = await f(threadsUrl(id, key, max), { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return [];
    const list = readThreads(await r.json());
    cache.set(id + ':' + max, { at: Date.now(), list });
    return list;
  } catch { return []; }
}
