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
    case 'tiktok': return DIGITS.test(e.id) ? `https://www.tiktok.com/player/v1/${e.id}?rel=0` : null;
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

/** Width over height of the player box. Each platform's own player fills it. */
export function aspectOf(e: Embed): string {
  if (e.shape === 'wide') return '16 / 9';
  if (e.shape === 'tall') return e.platform === 'instagram' ? '9 / 15' : '9 / 16';
  if (e.platform === 'instagram') return '4 / 6';
  return '1 / 1';
}

/** Is it a video (play) or a post (read)? Used for the label and the frame's name. */
export const isVideo = (e: Embed) => e.shape !== 'post' || e.platform === 'tiktok';
