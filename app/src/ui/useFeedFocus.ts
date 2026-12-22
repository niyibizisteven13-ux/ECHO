'use client';
import { useEffect, useState } from 'react';

/**
 * One video plays at a time, like Instagram: the player that is most on screen (at least 60% visible) is
 * active; scrolling it away pauses it and starts the next. One shared observer for the whole page.
 */
type Entry = { ratio: number; set: (on: boolean) => void };
const items = new Map<Element, Entry>();
let io: IntersectionObserver | null = null;
let active: Element | null = null;
const MIN = 0.6;

/** The video under the mouse on a laptop: it plays at once, even next to another video or half off screen. */
let hovered: Element | null = null;

function pick() {
  let best: Element | null = null;
  let top = MIN;
  for (const [el, e] of items) if (e.ratio >= top) { best = el; top = e.ratio; }
  if (hovered && items.has(hovered) && (items.get(hovered)?.ratio ?? 0) > 0) best = hovered;
  if (best === active) return;
  if (active) items.get(active)?.set(false);
  active = best;
  if (best) items.get(best)?.set(true);
}

function observer() {
  if (io || typeof IntersectionObserver === 'undefined') return io;
  io = new IntersectionObserver((xs) => {
    for (const x of xs) { const e = items.get(x.target); if (e) e.ratio = x.isIntersecting ? x.intersectionRatio : 0; }
    pick();
  }, { threshold: [0, 0.25, 0.5, 0.6, 0.75, 0.9, 1] });
  return io;
}

export function useFeedFocus(ref: React.RefObject<Element | null>, enabled: boolean): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    const o = enabled ? observer() : null;
    if (!el || !o) return;
    items.set(el, { ratio: 0, set: setOn });
    o.observe(el);
    return () => {
      o.unobserve(el);
      items.delete(el);
      if (hovered === el) hovered = null;
      if (active === el) { active = null; pick(); }
      setOn(false);
    };
  }, [ref, enabled]);
  return on;
}

/** Mouse over a video (laptop, like Instagram on the web): play it now; when the mouse leaves, scrolling decides again. */
export function hoverFocus(el: Element | null, on: boolean) {
  if (!el) return;
  if (on) hovered = el; else if (hovered === el) hovered = null;
  pick();
}
