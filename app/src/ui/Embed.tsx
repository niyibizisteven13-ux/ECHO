'use client';
/* eslint-disable @next/next/no-img-element -- the YouTube still comes from YouTube; next/image would proxy it */
import { useEffect, useRef, useState } from 'react';
import { aspectOf, canPreview, staysInside, isVideo, playerCommand, playerSrc, previewSrc, PLATFORM_NAME, ratioNum, type Embed } from '@/lib/embed';
import { autoplayAllowed, loadAutoplay, type AutoplayPref } from '@/lib/autoplay';
import { useLocal } from '@/lib/bus';
import { useFeedFocus } from './useFeedFocus';
import { Icon } from './Icon';

/** YouTube's own still for a video, so the grid and the feed show the real picture before the player loads. */
const still = (e: Embed) => (e.platform === 'youtube' ? `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg` : null);

/** What a player frame may do. A player that stays inside Echo cannot open new tabs or windows. */
const INSIDE = 'allow-scripts allow-same-origin allow-presentation allow-storage-access-by-user-activation';
const OPEN = INSIDE + ' allow-popups allow-popups-to-escape-sandbox';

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

/**
 * The platform's official player, exactly as it shows on any website: YouTube plays in YouTube's player,
 * a reel in Instagram's. It loads only when the card comes near the screen, to keep the feed fast and save data.
 * With `auto` (the feed), YouTube and TikTok play a muted preview while the card is the one most on screen,
 * and pause when it scrolls away, unless the person turned autoplay off or is on slow or saved data.
 * The platform's still stays under the player until it has loaded, so nothing flashes black.
 */
export function EmbedPlayer({ e, title, auto }: { e: Embed; title: string; auto?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const pref = useLocal(loadAutoplay, 'off' as AutoplayPref);
  const [may, setMay] = useState(false);
  const preview = !!auto && canPreview(e);
  const active = useFeedFocus(box, preview && may);

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string; type?: string } };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the network and motion settings are only known in the browser
    setMay(autoplayAllowed(pref, nav.connection, reduce));
  }, [pref]);

  useEffect(() => {
    const el = box.current;
    if (!el || near) return;
    const io = new IntersectionObserver((xs) => { if (xs.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // The address is set once, when the card comes near; after that play and pause are messages, never a reload.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fixed once when the card comes near
    if (near && !src) setSrc(preview ? previewSrc(e, active) : playerSrc(e));
  }, [near, src, preview, e, active]);

  useEffect(() => {
    const w = frame.current?.contentWindow;
    const cmd = preview && ready ? playerCommand(e, active) : null;
    if (!w || !cmd) return;
    if (e.platform === 'youtube') w.postMessage(JSON.stringify({ event: 'listening', id: e.id }), cmd.origin);
    w.postMessage(cmd.data, cmd.origin);
  }, [active, ready, preview, e]);

  return (
    <div ref={box} className={'em-box ' + e.shape + (ready ? ' ready' : '')} style={{ aspectRatio: aspectOf(e), ['--r' as string]: ratioNum(e) }} data-platform={e.platform} data-active={preview ? String(active) : undefined}>
      <EmbedThumb e={e} title={title} />
      {src && (
        <iframe
          ref={frame}
          src={src}
          title={`${PLATFORM_NAME[e.platform]} ${isVideo(e) ? 'video' : 'post'}: ${title}`}
          loading="lazy"
          onLoad={() => setReady(true)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox={staysInside(e) ? INSIDE : OPEN}
        />
      )}
    </div>
  );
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
