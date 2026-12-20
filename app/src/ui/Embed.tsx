'use client';
/* eslint-disable @next/next/no-img-element -- the YouTube still comes from YouTube; next/image would proxy it */
import { useEffect, useRef, useState } from 'react';
import { aspectOf, isVideo, playerSrc, PLATFORM_NAME, ratioNum, type Embed } from '@/lib/embed';
import { Icon } from './Icon';

/** YouTube's own still for a video, so the grid and the feed show the real picture before the player loads. */
const still = (e: Embed) => (e.platform === 'youtube' ? `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg` : null);

/** Before the player loads: the platform's still (YouTube) or a plain card that names the platform. */
export function EmbedThumb({ e, title }: { e: Embed; title: string }) {
  const s = still(e);
  return (
    <div className="em-thumb">
      {s && <img src={s} alt="" loading="lazy" referrerPolicy="no-referrer" />}
      <span className="em-badge"><Icon name={isVideo(e) ? 'play' : 'quote'} size={s ? 40 : 32} /><b>{PLATFORM_NAME[e.platform]}</b></span>
      <span className="e-sr">{`${PLATFORM_NAME[e.platform]}: ${title}`}</span>
    </div>
  );
}

/**
 * The platform's official player, exactly as it shows on any website: YouTube plays in YouTube's player,
 * a reel in Instagram's. It loads only when the card comes near the screen, to keep the feed fast and save data.
 */
export function EmbedPlayer({ e, title }: { e: Embed; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const src = playerSrc(e);
  useEffect(() => {
    const el = box.current;
    if (!el || near) return;
    const io = new IntersectionObserver((xs) => { if (xs.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <div ref={box} className={'em-box ' + e.shape} style={{ aspectRatio: aspectOf(e), ['--r' as string]: ratioNum(e) }} data-platform={e.platform}>
      {near && src ? (
        <iframe
          src={src}
          title={`${PLATFORM_NAME[e.platform]} ${isVideo(e) ? 'video' : 'post'}: ${title}`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-storage-access-by-user-activation"
        />
      ) : <EmbedThumb e={e} title={title} />}
    </div>
  );
}

/** Under the player: where it comes from, with a plain link to open it there. */
export function EmbedSource({ e }: { e: Embed }) {
  return (
    <a className="em-src" href={e.url} target="_blank" rel="noopener noreferrer nofollow">
      <Icon name="share" size={16} />Open on {PLATFORM_NAME[e.platform]}
    </a>
  );
}
