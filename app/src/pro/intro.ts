/**
 * The Pro introduction in the Home feed is shown once per phone. Seen means it was on screen, closed, or opened.
 * Kept tiny on purpose: Home imports it, so it must not pull in earn.ts or the Pro dashboard.
 */
const SEEN = 'echo:intro:pro';
/** The same key earn.ts writes when someone becomes Pro. A Pro needs no introduction. */
const PRO = 'echo:pro';

/** Once it has been drawn in this visit it stays until closed, so it never vanishes while someone reads it. */
let showing = false;

export function wantsProIntro(): boolean {
  if (showing) return true;
  try { return !localStorage.getItem(SEEN) && !localStorage.getItem(PRO); } catch { return false; }
}

/** Mark it seen. The card stays on screen for this visit unless it was closed. */
export function markProIntroSeen(now = Date.now()): void {
  showing = true;
  try { if (!localStorage.getItem(SEEN)) localStorage.setItem(SEEN, String(now)); } catch { /* full phone: it may show again */ }
}

/** Closed with the X or opened: gone now and for good. */
export function closeProIntro(now = Date.now()): void {
  showing = false;
  try { localStorage.setItem(SEEN, String(now)); } catch { /* ignore */ }
}
