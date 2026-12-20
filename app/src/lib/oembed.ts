/**
 * The public title and author of a pasted link, read from the platform's official oEmbed service, so a
 * contributor only pastes a link. Server only. Only the plain text comes back: never the platform's HTML.
 * Nothing about the contributor is sent, only the public link.
 */
import { hasOwnRatio, parseLink, snapRatio, type Embed } from './embed';
import { hasPhone } from './privacy';

export interface LinkInfo { title: string; author: string; thumb?: string; ratio?: number }

/** Official oEmbed address per platform (Meta has allowed calls without a token since June 2026). */
export function oembedUrl(e: Embed): string | null {
  const u = encodeURIComponent(e.url);
  switch (e.platform) {
    case 'youtube': return `https://www.youtube.com/oembed?format=json&url=${u}`;
    case 'tiktok': return `https://www.tiktok.com/oembed?url=${u}`;
    case 'x': return `https://publish.twitter.com/oembed?omit_script=true&dnt=true&url=${u}`;
    case 'instagram': return `https://graph.facebook.com/v25.0/instagram_oembed?omitscript=true&url=${u}`;
    case 'facebook': return `https://graph.facebook.com/v25.0/${e.shape === 'post' ? 'oembed_post' : 'oembed_video'}?omitscript=true&url=${u}`;
    case 'threads': return null;
  }
}

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/gi;
/** Plain text only: tags, links, phone numbers and emails removed, spaces tidied, length capped. */
export function clean(s: unknown, max: number): string {
  if (typeof s !== 'string') return '';
  let t = s.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;|&gt;/g, ' ');
  t = t.replace(/https?:\/\/\S+/g, ' ').replace(EMAIL, ' ').replace(/[#@]\S+/g, ' ');
  if (hasPhone(t)) t = t.replace(/(?:\+?\d[\s().-]?){9,}/g, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
}

/** X's oEmbed has no title, only the post's HTML: take the words of the post. */
const xText = (html: unknown) => (typeof html === 'string' ? (html.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '') : '');

export function readInfo(e: Embed, j: Record<string, unknown>): LinkInfo {
  const raw = e.platform === 'x' ? xText(j.html) : j.title;
  const thumb = typeof j.thumbnail_url === 'string' && /^https:\/\//.test(j.thumbnail_url) ? j.thumbnail_url : undefined;
  // YouTube's player size is the video's shape (its still is always 4:3); others: the still's size.
  const ratio = !hasOwnRatio(e) ? undefined : e.platform === 'youtube' ? snapRatio(j.width, j.height) : snapRatio(j.thumbnail_width, j.thumbnail_height) ?? snapRatio(j.width, j.height);
  return { title: clean(raw, 120), author: clean(j.author_name, 60), thumb, ratio };
}

const cache = new Map<string, { at: number; info: LinkInfo | null }>();

export async function fetchInfo(raw: string, f: typeof fetch = fetch): Promise<LinkInfo | null> {
  const e = parseLink(raw);
  if (!e) return null;
  const hit = cache.get(e.url);
  if (hit && Date.now() - hit.at < 3600e3) return hit.info;
  const url = oembedUrl(e);
  let info: LinkInfo | null = null;
  if (url) {
    try {
      const r = await f(url, { signal: AbortSignal.timeout(4000), headers: { accept: 'application/json' } });
      if (r.ok) info = readInfo(e, (await r.json()) as Record<string, unknown>);
    } catch { info = null; }
  }
  if (cache.size > 500) cache.clear();
  cache.set(e.url, { at: Date.now(), info });
  return info;
}
