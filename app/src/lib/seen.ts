'use client';
/** Marks posts as seen: the first time each was half on screen for a second. Kept on the phone only; loaded after the feed shows. */
import { loadSeen, SEEN_KEY as KEY } from './rank';

const MAX = 400;
const LOOK = 1000;

function mark(id: string) {
  const all = loadSeen();
  if (all[id]) return;
  all[id] = Date.now();
  const keep = Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, MAX);
  // No change event: seeing a post must never move the feed while the person reads it.
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep))); } catch { /* full or private mode */ }
}

let io: IntersectionObserver | null = null;
const ids = new WeakMap<Element, string>();
const waits = new WeakMap<Element, number>();

/** Watch a post card; it counts as seen once at least half of it stays on screen for a second. */
export function watchSeen(el: Element | null, id: string): () => void {
  if (!el || typeof IntersectionObserver === 'undefined') return () => {};
  io ??= new IntersectionObserver((xs) => {
    for (const x of xs) {
      const t = waits.get(x.target);
      if (x.isIntersecting) {
        if (t === undefined) waits.set(x.target, window.setTimeout(() => { const i = ids.get(x.target); if (i) mark(i); }, LOOK));
      } else if (t !== undefined) { window.clearTimeout(t); waits.delete(x.target); }
    }
  }, { threshold: 0.5 });
  ids.set(el, id);
  io.observe(el);
  return () => { io?.unobserve(el); const t = waits.get(el); if (t !== undefined) window.clearTimeout(t); waits.delete(el); };
}
