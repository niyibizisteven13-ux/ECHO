/**
 * Comments from YouTube, read with YouTube's official Data API (commentThreads), so people read them inside
 * Echo without leaving. Server only, and only when the owner sets YOUTUBE_API_KEY. Plain text only.
 * Other apps (TikTok, Instagram, Facebook, X, Threads) do not let other sites read their comments without an
 * approved app (TikTok only for approved researchers), so Echo shows only its own comments for them.
 *
 * Clean standard (owner, Dec 2026): Echo shows only real, readable comments, each once. It drops repeats (same
 * words, or a second comment by the same person), bot and spam patterns ("sub to my channel", "DM me on
 * Telegram", giveaways, money offers), one-word or emoji-only comments, and anything Echo's own checks stop.
 * Emoji are removed, so comments look like the rest of Echo. Nothing is written or rewritten by AI.
 */
import { clean } from './oembed';
import { autoCheck } from './safety';

export interface OutsideComment { by: string; text: string; likes: number; at: string }
export const YT_ID = /^[\w-]{11}$/;

export function threadsUrl(id: string, key: string, max = 50) {
  return `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&maxResults=${Math.min(100, Math.max(1, max))}&order=relevance&textFormat=plainText&videoId=${id}&key=${encodeURIComponent(key)}`;
}

/** How many YouTube comments the sheet shows at most, after cleaning. */
export const YT_SHOW = 10;

const EMOJI = /(\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3])/gu;
/** Bot, spam and self-promotion patterns seen under videos. */
const SPAM = [
  /\b(sub(scribe)?\s*(to|2)\s*(me|my)|sub4sub|check\s+(out\s+)?my\s+(channel|page|profile|video)|visit\s+my\s+channel|follow\s+me)\b/i,
  /\b(whats\s?app|telegram|signal|dm\s+me|inbox\s+me|text\s+me|message\s+me)\b/i,
  /\b(giveaway|i\s+won|congratulations?,?\s+you|claim\s+your|free\s+money|earn\s+\$?\d+|per\s+day|crypto|bitcoin|forex|binary\s+options|investment\s+manager|financial\s+advis[eo]r)\b/i,
  /^\W*(first|who'?s\s+(here|watching)\s+in\s+\d{4}|like\s+if\s+you|who\s+else)\b.{0,20}$/i,
];

/** The words of a comment, for spotting repeats: lower case, letters and numbers only. */
export const sameWords = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Is this a real, readable comment? (At least 3 words, mostly letters, no spam, passes Echo's checks.) */
export function isCleanComment(text: string): boolean {
  const words = sameWords(text).split(' ').filter(Boolean);
  if (words.length < 3) return false;
  const letters = (text.match(/\p{L}/gu) ?? []).length;
  if (letters < text.replace(/\s/g, '').length * 0.6) return false;
  if (/(.)\1{5,}/u.test(text) || /(\p{L}{2,3})\1{3,}/iu.test(text)) return false;
  if (new Set(words).size < words.length / 2) return false;
  if (SPAM.some((r) => r.test(text))) return false;
  return autoCheck(text).ok;
}

/**
 * The top comments, cleaned like every other outside text (no links, phone numbers, emails or emoji), then only
 * clean ones, each once: no repeated words and one comment per person. YouTube's order (most relevant) is kept.
 */
export function readThreads(j: unknown, show = YT_SHOW): OutsideComment[] {
  const items = (j as { items?: unknown[] })?.items;
  if (!Array.isArray(items)) return [];
  const seenText = new Set<string>(), seenBy = new Set<string>();
  const out: OutsideComment[] = [];
  for (const it of items) {
    if (out.length >= show) break;
    const s = (it as { snippet?: { topLevelComment?: { snippet?: Record<string, unknown> } } })?.snippet?.topLevelComment?.snippet;
    if (!s) continue;
    const raw = typeof s.textOriginal === 'string' ? s.textOriginal : s.textDisplay;
    const text = clean(typeof raw === 'string' ? raw.replace(EMOJI, ' ') : raw, 300);
    if (!text || !isCleanComment(text)) continue;
    const by = clean(String(s.authorDisplayName ?? '').replace(/^@/, '').replace(EMOJI, ''), 40) || 'YouTube viewer';
    const key = sameWords(text), who = String(s.authorChannelId && typeof s.authorChannelId === 'object' ? (s.authorChannelId as { value?: unknown }).value : by).toLowerCase();
    if (seenText.has(key) || seenBy.has(who)) continue;
    seenText.add(key); seenBy.add(who);
    out.push({ by, text, likes: Number(s.likeCount) || 0, at: typeof s.publishedAt === 'string' ? s.publishedAt : '' });
  }
  return out;
}

const cache = new Map<string, { at: number; list: OutsideComment[] }>();
/** One unit whatever `max` (up to 100): the sheet asks 50 and shows the clean 10; Oasis reads 100 and keeps every clean one. */
export async function fetchYouTubeComments(id: string, key = process.env.YOUTUBE_API_KEY, f: typeof fetch = fetch, max = 50, show = YT_SHOW): Promise<OutsideComment[] | null> {
  if (!key || !YT_ID.test(id)) return null;
  const hit = cache.get(id + ':' + max + ':' + show);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.list;
  try {
    const r = await f(threadsUrl(id, key, max), { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return [];
    const list = readThreads(await r.json(), show);
    if (cache.size >= 500) cache.delete(cache.keys().next().value as string);
    cache.set(id + ':' + max + ':' + show, { at: Date.now(), list });
    return list;
  } catch { return []; }
}
