'use client';
import { useEffect, useRef, useState } from 'react';
import { aspectOf, canPreview, staysInside, isVideo, playerCommand, playerSrc, previewSrc, PLATFORM_NAME, ratioNum, readPlayerMessage, soundCommand, fillsCard, FEED_FILL, AUTOPLAY_BLOCKED, coverSrc, readInstagramHeight, type Embed } from '@/lib/embed';
import { useT } from '@/i18n';
import { autoplayAllowed, loadAutoplay, type AutoplayPref } from '@/lib/autoplay';
import { useLocal } from '@/lib/bus';
import { hoverFocus, useFeedFocus } from './useFeedFocus';
import { Icon } from './Icon';
import { EmbedThumb } from './EmbedStill';

export { EmbedThumb, EmbedSource } from './EmbedStill';

/** What a player frame may do. A player that stays inside Echo cannot open new tabs or windows. */
const INSIDE = 'allow-scripts allow-same-origin allow-presentation allow-storage-access-by-user-activation';
const OPEN = INSIDE + ' allow-popups allow-popups-to-escape-sandbox';

/** Like Instagram: once a person turns sound on, the next video in the feed plays with sound too (until the page closes). */
let soundOn = false;
/** If TikTok's player never says it is ready, show it anyway after this long. */
const READY_WAIT = 8000;
/** If Instagram's page never says it loaded, it failed (refused, or an error page): show Echo's card instead. */
const INSTAGRAM_WAIT = 10000;

/**
 * The platform's official player, exactly as it shows on any website: YouTube plays in YouTube's player,
 * a reel in Instagram's. It loads only when the card comes near the screen, to keep the feed fast and save data.
 * With `auto` (the feed), YouTube and TikTok play a muted preview while the card is the one most on screen,
 * and pause when it scrolls away, unless the person turned autoplay off or is on slow or saved data.
 * The platform's still stays under the player until it has loaded, so nothing flashes black.
 */
export function EmbedPlayer({ e, title, auto, cover }: { e: Embed; title: string; auto?: boolean; cover?: boolean }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const pref = useLocal(loadAutoplay, 'off' as AutoplayPref);
  const [may, setMay] = useState(false);
  const preview = !!auto && canPreview(e);
  const tiktok = e.platform === 'tiktok';
  const active = useFeedFocus(box, preview && may);

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string; type?: string } };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // A cover in Discover is never moving, so only data matters for it (Data Saver, 2G/3G); the feed follows Settings too.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the network and motion settings are only known in the browser
    setMay(cover ? autoplayAllowed('auto', nav.connection, false) : autoplayAllowed(pref, nav.connection, reduce));
  }, [pref, cover]);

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
    if (near && !src && !(cover && !may)) setSrc(cover ? coverSrc(e) : preview ? previewSrc(e, active) : playerSrc(e));
  }, [near, src, preview, cover, may, e, active]);

  // TikTok's player says when it is ready, playing, muted, or refused. Until it is ready the still stays on top,
  // so TikTok's own "Watch now on TikTok" screen never shows; if it refuses, Echo shows its own quiet card.
  useEffect(() => {
    if (!tiktok) return;
    const on = (ev: MessageEvent) => {
      if (!frame.current || ev.source !== frame.current.contentWindow) return;
      const m = readPlayerMessage(ev.origin, ev.data);
      if (!m) return;
      if (m.type === 'ready') {
        // Start muted, as browsers allow only muted videos to play by themselves (unless sound was turned on).
        const s = soundCommand(soundOn);
        frame.current.contentWindow?.postMessage(s.data, s.origin);
        setReady(true);
      } else if (m.type === 'error') {
        // The browser stopping autoplay is not a broken video: it waits for a tap. Anything else, Echo's own card.
        if (m.code === AUTOPLAY_BLOCKED) { setReady(true); setPlaying(false); } else setFailed(true);
      }
      else if (m.type === 'state') { setPlaying(m.playing); if (m.playing) setReady(true); }
      else setSound(!m.muted);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [tiktok]);

  // Instagram's page says when it loaded and how tall it is; until then the still stays on top.
  const insta = e.platform === 'instagram';
  const [tall, setTall] = useState<number | null>(null);
  const said = useRef(false);
  useEffect(() => {
    if (!insta) return;
    const on = (ev: MessageEvent) => {
      if (!frame.current || ev.source !== frame.current.contentWindow) return;
      const h = readInstagramHeight(ev.origin, ev.data);
      if (h) { said.current = true; setTall(h); setReady(true); }
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [insta]);
  // Counted from when the page is asked for, so a page that never loads at all also ends in Echo's card.
  useEffect(() => {
    if (!insta || !src) return;
    const t = window.setTimeout(() => { if (!said.current) setFailed(true); }, INSTAGRAM_WAIT);
    return () => window.clearTimeout(t);
  }, [insta, src]);

  // When the card changes size (window resized, phone turned, layout switch), some players keep the size they
  // first drew at and leave an empty band. Once the card settles, the frame is made 1px narrower for one frame and
  // back, so the player inside gets a fresh resize and redraws at the card's full size. Never a reload.
  useEffect(() => {
    const el = box.current;
    if (!el || !src || typeof ResizeObserver === 'undefined') return;
    let w = 0, t = 0, raf = 0;
    const ro = new ResizeObserver(([en]) => {
      const nw = Math.round(en.contentRect.width);
      if (!w) { w = nw; return; }
      if (Math.abs(nw - w) < 2) return;
      w = nw;
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const f = frame.current;
        if (!f) return;
        f.style.width = 'calc(100% - 1px)';
        raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { f.style.width = ''; }); });
      }, 250);
    });
    ro.observe(el);
    return () => { ro.disconnect(); window.clearTimeout(t); cancelAnimationFrame(raf); };
  }, [src]);

  const loaded = () => {
    if (insta) return;
    if (!tiktok) { setReady(true); return; }
    window.setTimeout(() => setReady(true), READY_WAIT);
  };

  const send = (cmd: { origin: string; data: string | Record<string, unknown> } | null) => {
    const w = frame.current?.contentWindow;
    if (w && cmd) w.postMessage(cmd.data, cmd.origin);
  };

  useEffect(() => {
    const w = frame.current?.contentWindow;
    const cmd = preview && ready && !failed ? playerCommand(e, active) : null;
    if (!w || !cmd) return;
    if (e.platform === 'youtube') w.postMessage(JSON.stringify({ event: 'listening', id: e.id }), cmd.origin);
    w.postMessage(cmd.data, cmd.origin);
    // Like Instagram: once sound is on, the next video that plays has sound too.
    if (active && soundOn) {
      const s = soundCommand(true, e.platform);
      w.postMessage(s.data, s.origin);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the player was just told to play with sound
      setSound(true);
    }
  }, [active, ready, failed, preview, tiktok, e]);

  // Tap the video, like Instagram: a still video starts with sound; a playing one turns its sound on or off.
  const tap = () => {
    const on = !playing || !sound;
    if (!playing) send(playerCommand(e, true));
    send(soundCommand(on, e.platform));
    soundOn = on;
    setSound(on);
  };
  // YouTube keeps its own buttons (YouTube's rules), so its sound button is a small chip in the corner, not the whole video.
  const ytSound = () => {
    const on = !sound;
    send(soundCommand(on, 'youtube'));
    soundOn = on;
    setSound(on);
  };

  const fill = (preview || !!cover) && fillsCard(e);
  const showFrame = src && !failed;
  return (
    <div ref={box} className={'em-box ' + e.shape + (fill ? ' fill' : '') + (cover ? ' cover' : '') + (ready && !failed ? ' ready' : '')} style={fill ? { aspectRatio: '4 / 5', ['--r' as string]: FEED_FILL, ['--vr' as string]: ratioNum(e) } : tall && !failed ? { height: tall, ['--r' as string]: ratioNum(e) } : { aspectRatio: aspectOf(e), ['--r' as string]: ratioNum(e) }} data-platform={e.platform} data-active={preview ? String(active) : undefined} data-failed={failed ? 'true' : undefined}
      onPointerEnter={preview && may ? (ev) => { if (ev.pointerType === 'mouse') hoverFocus(box.current, true); } : undefined}
      onPointerLeave={preview && may ? (ev) => { if (ev.pointerType === 'mouse') hoverFocus(box.current, false); } : undefined}>
      <EmbedThumb e={e} title={title} />
      {showFrame && (
        <iframe
          ref={frame}
          src={src}
          title={`${PLATFORM_NAME[e.platform]} ${isVideo(e) ? 'video' : 'post'}: ${title}`}
          loading="lazy"
          onLoad={loaded}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox={staysInside(e) ? INSIDE : OPEN}
          tabIndex={tiktok && (preview || cover) ? -1 : undefined}
        />
      )}
      {tiktok && preview && ready && !failed && (
        <button type="button" className="em-tap" onClick={tap} aria-label={!playing ? t('video.play') : sound ? t('video.sound_off') : t('video.sound_on')}>
          <span className="em-sound" aria-hidden="true"><Icon name={playing && sound ? 'sound' : 'muted'} size={16} /></span>
        </button>
      )}
      {e.platform === 'youtube' && preview && ready && !failed && active && (
        <button type="button" className="em-yts" onClick={ytSound} aria-label={sound ? t('video.sound_off') : t('video.sound_on')} aria-pressed={sound}>
          <span className="em-sound" aria-hidden="true"><Icon name={sound ? 'sound' : 'muted'} size={16} /></span>
        </button>
      )}
      {failed && !cover && (
        <div className="em-fail" role="status"><Icon name="play" size={32} /><span>{t('video.cant_play')}</span></div>
      )}
    </div>
  );
}
