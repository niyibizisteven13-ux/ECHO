'use client';
/* eslint-disable @next/next/no-img-element -- the YouTube still comes from YouTube; next/image would proxy it */
import { aspectOf, fillsCard, FEED_FILL, isVideo, PLATFORM_NAME, ratioNum, staysInside, type Embed } from '@/lib/embed';
import { Icon } from './Icon';

/** The light parts of a link post (still, source link). The player itself (Embed.tsx) loads only where a post plays. */

/** YouTube's own still for a video, so the grid and the feed show the real picture before the player loads. */
const still = (e: Embed) => (e.platform === 'youtube' ? `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg` : null);

/** Before the player loads: the platform's still (YouTube) or a plain card that names the platform. */
export function EmbedThumb({ e, title }: { e: Embed; title: string }) {
  const s = still(e);
  return (
    <div className="em-thumb">
      {s && <img src={s} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(ev) => { ev.currentTarget.hidden = true; }} />}
      <span className="em-badge"><Icon name={isVideo(e) ? 'play' : 'quote'} size={s ? 40 : 32} /><b>{PLATFORM_NAME[e.platform]}</b></span>
      <span className="e-sr">{`${PLATFORM_NAME[e.platform]}: ${title}`}</span>
    </div>
  );
}

/** The player's box with the still, shown while the player's code loads, so the card never jumps. */
export function EmbedHold({ e, title }: { e: Embed; title: string }) {
  const fill = fillsCard(e);
  return <div className={'em-box ' + e.shape + (fill ? ' fill' : '')} style={fill ? { aspectRatio: '4 / 5', ['--r' as string]: FEED_FILL } : { aspectRatio: aspectOf(e), ['--r' as string]: ratioNum(e) }} data-platform={e.platform}><EmbedThumb e={e} title={title} /></div>;
}

/** Under the player: where it comes from, with a plain link to open it there (not for players that stay inside Echo). */
export function EmbedSource({ e }: { e: Embed }) {
  if (staysInside(e)) return null;
  return (
    <a className="em-src" href={e.url} target="_blank" rel="noopener noreferrer nofollow">
      <Icon name="share" size={16} />Open on {PLATFORM_NAME[e.platform]}
    </a>
  );
}
