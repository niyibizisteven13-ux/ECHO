/**
 * Links from other apps, shown in the Echo feed with that app's own official player,
 * the same way any website embeds a YouTube video. Echo does not restyle them.
 *
 * Only these hosts are accepted, only over https. The player address is built here from the
 * post's id, never taken from the pasted text, so a link cannot point the frame anywhere else.
 */
export type Platform = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'x' | 'threads';

export interface Embed {
  platform: Platform;
  /** Video, reel or post id on that platform. */
  id: string;
  /** Clean public link to open it on the platform. */
  url: string;
  /** Wide video, tall video (shorts, reels, TikTok), or a post. */
  shape: 'wide' | 'tall' | 'post';
  /** Facebook and Threads need the author's handle or the full link to build the player. */
  extra?: string;
  /** The video's real width over height, when the platform says (old 4:3 videos, square clips, 21:9 films). */
  ratio?: number;
}

export const PLATFORM_NAME: Record<Platform, string> = {
  youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', x: 'X', threads: 'Threads',
};

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const DIGITS = /^\d{1,25}$/;
const HANDLE = /^[A-Za-z0-9._]{1,40}$/;

const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www|m|mobile|music)\./, '');
const parts = (u: URL) => u.pathname.split('/').filter(Boolean);

/** Read a pasted link. Returns null when it is not a public post on a platform Echo supports. */
export function parseLink(raw: string): Embed | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const h = host(u);
  const p = parts(u);

  if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
    const v = u.searchParams.get('v');
    if (p[0] === 'watch' && v && ID.test(v)) return yt(v, 'wide');
    if ((p[0] === 'shorts') && p[1] && ID.test(p[1])) return yt(p[1], 'tall');
    if ((p[0] === 'embed' || p[0] === 'live' || p[0] === 'v') && p[1] && ID.test(p[1])) return yt(p[1], 'wide');
    return null;
  }
  if (h === 'youtu.be') return p[0] && ID.test(p[0]) ? yt(p[0], 'wide') : null;

  if (h === 'tiktok.com') {
    // https://www.tiktok.com/@user/video/7351234567890123456
    const i = p.indexOf('video');
    if (i >= 0 && p[i + 1] && DIGITS.test(p[i + 1])) {
      const who = p[0]?.startsWith('@') && HANDLE.test(p[0].slice(1)) ? p[0] : '';
      return { platform: 'tiktok', id: p[i + 1], url: `https://www.tiktok.com/${who ? who + '/' : ''}video/${p[i + 1]}`, shape: 'tall' };
    }
    return null;
  }

  if (h === 'instagram.com') {
    // /p/CODE, /reel/CODE, /reels/CODE, /tv/CODE, also /user/p/CODE
    const i = p.findIndex((x) => x === 'p' || x === 'reel' || x === 'reels' || x === 'tv');
    if (i >= 0 && p[i + 1] && ID.test(p[i + 1])) {
      const reel = p[i] !== 'p';
      return { platform: 'instagram', id: p[i + 1], url: `https://www.instagram.com/${reel ? 'reel' : 'p'}/${p[i + 1]}/`, shape: reel ? 'tall' : 'post' };
    }
    return null;
  }

  if (h === 'facebook.com' || h === 'fb.watch') {
    if (h === 'fb.watch') return p[0] && ID.test(p[0]) ? fb(`https://fb.watch/${p[0]}/`, p[0], 'wide') : null;
    const v = u.searchParams.get('v');
    if (p[0] === 'watch' && v && DIGITS.test(v)) return fb(`https://www.facebook.com/watch/?v=${v}`, v, 'wide');
    if (p[0] === 'reel' && p[1] && DIGITS.test(p[1])) return fb(`https://www.facebook.com/reel/${p[1]}`, p[1], 'tall');
    // /{page}/videos/{id} or /{page}/posts/{id}
    if (p.length >= 3 && HANDLE.test(p[0]) && (p[1] === 'videos' || p[1] === 'posts') && ID.test(p[2])) {
      return fb(`https://www.facebook.com/${p[0]}/${p[1]}/${p[2]}`, p[2], p[1] === 'videos' ? 'wide' : 'post');
    }
    return null;
  }

  if (h === 'x.com' || h === 'twitter.com') {
    // /user/status/123
    if (p.length >= 3 && HANDLE.test(p[0]) && p[1] === 'status' && DIGITS.test(p[2])) {
      return { platform: 'x', id: p[2], url: `https://x.com/${p[0]}/status/${p[2]}`, shape: 'post' };
    }
    return null;
  }

  if (h === 'threads.net' || h === 'threads.com') {
    // /@user/post/CODE
    if (p.length >= 3 && p[0].startsWith('@') && HANDLE.test(p[0].slice(1)) && p[1] === 'post' && ID.test(p[2])) {
      return { platform: 'threads', id: p[2], url: `https://www.threads.com/${p[0]}/post/${p[2]}`, shape: 'post', extra: p[0].slice(1) };
    }
    return null;
  }
  return null;
}

const yt = (id: string, shape: 'wide' | 'tall'): Embed =>
  ({ platform: 'youtube', id, url: shape === 'tall' ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, shape });
const fb = (url: string, id: string, shape: Embed['shape']): Embed => ({ platform: 'facebook', id, url, shape, extra: url });

/** The official player address for an embed, rebuilt from checked parts. */
export function playerSrc(e: Embed): string | null {
  if (e.platform !== 'facebook' && !ID.test(e.id)) return null;
  switch (e.platform) {
    case 'youtube': return `https://www.youtube-nocookie.com/embed/${e.id}?rel=0&playsinline=1`;
    case 'tiktok': return DIGITS.test(e.id) ? `https://www.tiktok.com/player/v1/${e.id}?rel=0&loop=1&description=0&music_info=0` : null;
    case 'instagram': return `https://www.instagram.com/${e.shape === 'tall' ? 'reel' : 'p'}/${e.id}/embed/`;
    case 'x': return DIGITS.test(e.id) ? `https://platform.twitter.com/embed/Tweet.html?id=${e.id}&dnt=true` : null;
    case 'threads': return e.extra && HANDLE.test(e.extra) ? `https://www.threads.com/@${e.extra}/post/${e.id}/embed` : null;
    case 'facebook': {
      const again = e.extra ? parseLink(e.extra) : null;
      if (!again || again.platform !== 'facebook') return null;
      const href = encodeURIComponent(again.url);
      return again.shape === 'post'
        ? `https://www.facebook.com/plugins/post.php?href=${href}&show_text=true`
        : `https://www.facebook.com/plugins/video.php?href=${href}&show_text=false`;
    }
  }
}

/**
 * Players that keep the person inside Echo (owner, Dec 2026): TikTok's player can't open TikTok in a new tab
 * (no popups in its frame), it loops so TikTok's "more videos" end screen never shows, it hides the caption and
 * music links, and the post has no "Open on TikTok" link. Comments always stay in Echo's own sheet.
 */
export const staysInside = (e: Embed) => e.platform === 'tiktok';

/** Players Echo can start and stop while the feed scrolls (muted preview, like Instagram and YouTube). */
export const canPreview = (e: Embed) => e.platform === 'youtube' || e.platform === 'tiktok';

/**
 * The same official player, set up for a muted preview that Echo starts and stops while scrolling:
 * YouTube's IFrame API (enablejsapi) and TikTok's player messages. `play` starts it at once (muted).
 */
export function previewSrc(e: Embed, play: boolean): string | null {
  const base = playerSrc(e);
  if (!base || !canPreview(e)) return base;
  if (e.platform === 'youtube') return `${base}&enablejsapi=1&mute=1&autoplay=${play ? 1 : 0}&loop=1&playlist=${e.id}`;
  // TikTok in the feed looks like a video on Instagram: no TikTok buttons, bar or menu; Echo draws one sound button.
  return `${base}&muted=1&autoplay=${play ? 1 : 0}&controls=0&native_context_menu=0&closed_caption=0`;
}

/**
 * What TikTok's player tells the page (its official postMessage API): ready, playing or paused, sound on or off,
 * or an error. TikTok refuses to play when it can't tell which website the player is on (localhost, or a page
 * that sends no referrer): it answers "request quota exceeded" and shows its own "Watch now on TikTok" screen.
 * Echo listens for that error and never shows that screen.
 */
export type PlayerEvent = { type: 'ready' } | { type: 'error'; code?: number } | { type: 'state'; playing: boolean } | { type: 'mute'; muted: boolean };
export function readPlayerMessage(origin: string, data: unknown): PlayerEvent | null {
  if (origin !== 'https://www.tiktok.com') return null;
  let d = data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return null; } }
  if (!d || typeof d !== 'object' || (d as Record<string, unknown>)['x-tiktok-player'] !== true) return null;
  const { type, value } = d as { type?: unknown; value?: unknown };
  if (type === 'onPlayerReady') return { type: 'ready' };
  if (type === 'onPlayerError' || type === 'onError') {
    const code = value && typeof value === 'object' ? Number((value as { errorCode?: unknown }).errorCode) : NaN;
    return Number.isFinite(code) ? { type: 'error', code } : { type: 'error' };
  }
  if (type === 'onStateChange' && typeof value === 'number') return { type: 'state', playing: value === 1 };
  if (type === 'onMute' && typeof value === 'boolean') return { type: 'mute', muted: value };
  return null;
}

/** TikTok's code when the browser stopped a video from starting by itself: the video is fine, a tap plays it. */
export const AUTOPLAY_BLOCKED = 3002;

export const soundCommand = (on: boolean, platform: Platform = 'tiktok'): { origin: string; data: string | Record<string, unknown> } =>
  platform === 'youtube'
    ? { origin: 'https://www.youtube-nocookie.com', data: JSON.stringify({ event: 'command', func: on ? 'unMute' : 'mute', args: [] }) }
    : { origin: 'https://www.tiktok.com', data: { type: on ? 'unMute' : 'mute', value: null, 'x-tiktok-player': true } };

/** The message that plays or pauses a preview player (sent with postMessage to the player's own origin). */
export function playerCommand(e: Embed, play: boolean): { origin: string; data: string | Record<string, unknown> } | null {
  if (e.platform === 'youtube') return { origin: 'https://www.youtube-nocookie.com', data: JSON.stringify({ event: 'command', func: play ? 'playVideo' : 'pauseVideo', args: [] }) };
  if (e.platform === 'tiktok') return { origin: 'https://www.tiktok.com', data: { type: play ? 'play' : 'pause', value: null, 'x-tiktok-player': true } };
  return null;
}

/**
 * Width over height of the player box, each platform's own shape: YouTube 16:9; TikTok, Shorts, reels and
 * Facebook reels 9:16; an Instagram post 4:5 plus its name bar and buttons; posts from X, Threads and Facebook
 * about as tall as wide.
 */
export function aspectOf(e: Embed): string {
  if (e.ratio && hasOwnRatio(e)) return `${e.ratio}`;
  if (e.shape === 'wide') return '16 / 9';
  if (e.shape === 'tall') return '9 / 16';
  if (e.platform === 'instagram') return '4 / 6';
  return '4 / 5';
}

/** Players that are only the video (no name bar or caption around it) take the video's own shape. */
export const hasOwnRatio = (e: Embed) => e.platform === 'youtube' || e.platform === 'tiktok' || (e.platform === 'facebook' && e.shape !== 'post');

/** Common shapes, tallest to widest. A measured size snaps to the nearest, so cards line up. */
export const RATIOS: Array<[number, string]> = [[9 / 16, '9:16'], [2 / 3, '2:3'], [3 / 4, '3:4'], [4 / 5, '4:5'], [1, '1:1'], [4 / 3, '4:3'], [3 / 2, '3:2'], [16 / 9, '16:9'], [21 / 9, '21:9']];
export function snapRatio(w: unknown, h: unknown): number | undefined {
  const a = Number(w), b = Number(h);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return undefined;
  const r = a / b;
  return RATIOS.reduce((best, [x]) => (Math.abs(Math.log(x / r)) < Math.abs(Math.log(best / r)) ? x : best), RATIOS[0][0]);
}

/** The shape's name, for the preview: "16:9", "9:16". */
export function ratioLabel(e: Embed): string {
  if (e.ratio && hasOwnRatio(e)) return RATIOS.find(([x]) => x === e.ratio)?.[1] ?? '16:9';
  if (e.shape === 'wide') return '16:9';
  if (e.shape === 'tall') return '9:16';
  return e.platform === 'instagram' ? '4:5' : 'Post';
}

/** Is it a video (play) or a post (read)? Used for the label and the frame's name. */
export const isVideo = (e: Embed) => e.shape !== 'post' || e.platform === 'tiktok';

/** The box shape as a number (width over height), for sizing the box on short screens. */
export function ratioNum(e: Embed): number {
  const [w, h = '1'] = aspectOf(e).split('/');
  return Number(w) / Number(h);
}

/**
 * Like Instagram, a tall TikTok in the feed fills a 4:5 card edge to edge: no empty space at the sides, the top and
 * bottom of the video are trimmed a little (the player is drawn at its own shape and centred). Wider videos keep their shape.
 */
export const FEED_FILL = 4 / 5;
export const fillsCard = (e: Embed) => e.platform === 'tiktok' && ratioNum(e) < FEED_FILL;

/**
 * TikTok's official oEmbed no longer gives a cover picture (checked 22 Dec 2026), so in Discover a TikTok tile shows
 * TikTok's own player, still and silent, with no buttons: it draws the video's cover itself.
 */
export const coversWithPlayer = (e: Embed) => e.platform === 'tiktok';
export function coverSrc(e: Embed): string | null {
  const base = playerSrc(e);
  return base && coversWithPlayer(e) ? `${base}&muted=1&autoplay=0&controls=0&native_context_menu=0&closed_caption=0` : null;
}

/**
 * Instagram's embed page tells its host page how tall it is ({"type":"MEASURE","details":{"height":…}}), the same
 * message Instagram's own embed.js listens for. Echo treats it as "the post loaded" and sizes the box to it.
 * Without it (Instagram refused, or sent an error page), the post shows Echo's own card, never a broken page.
 */
export function readInstagramHeight(origin: string, data: unknown): number | null {
  if (origin !== 'https://www.instagram.com') return null;
  let d = data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return null; } }
  if (!d || typeof d !== 'object' || (d as { type?: unknown }).type !== 'MEASURE') return null;
  const h = Number((d as { details?: { height?: unknown } }).details?.height);
  return Number.isFinite(h) && h > 50 && h < 5000 ? Math.round(h) : null;
}
