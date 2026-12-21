/**
 * Pull a bottom sheet down to close it, like Instagram's sheets. Loaded only when a sheet opens on a phone.
 * Starts only when the sheet is scrolled to the top and the pull is mostly downward, so reading and typing never close it.
 * Inputs, sliders and anything marked data-noswipe (carousels) keep their own touch.
 * The scrim fades with the pull; reduce motion closes at once without the slide.
 */
/** How far (px) or how fast (px per ms) a pull must go before the sheet closes. */
export const CLOSE_AT = 96;
export const CLOSE_SPEED = 0.6;

/** Pure, so it is easy to test: does a downward pull of `dy` px over `ms` close the sheet? */
export const shouldClose = (dy: number, ms: number) => dy > CLOSE_AT || (dy > 24 && dy / Math.max(ms, 1) > CLOSE_SPEED);

export function attach(el: HTMLElement, onClose: () => void): () => void {
  const ov = el.parentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let y0 = 0, x0 = 0, t0 = 0, dy = 0, live = false, armed = false;
  const reset = (animate: boolean) => {
    el.style.transition = animate && !calm ? 'transform .22s var(--ease)' : '';
    el.style.transform = '';
    if (ov) ov.style.opacity = '';
  };
  const start = (e: TouchEvent) => {
    const t = e.target as HTMLElement;
    armed = e.touches.length === 1 && el.scrollTop <= 0 && !t.closest('input,textarea,select,[contenteditable],[data-noswipe],input[type=range]');
    live = false; dy = 0;
    if (!armed) return;
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = performance.now();
  };
  const move = (e: TouchEvent) => {
    if (!armed) return;
    const d = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
    if (!live) {
      if (d < 6 && dx < 6) return;
      // Upward or sideways: leave it to scrolling.
      if (d <= 0 || dx > d || el.scrollTop > 0) { armed = false; return; }
      live = true;
      el.style.transition = 'none';
    }
    e.preventDefault();
    dy = Math.max(0, d);
    el.style.transform = `translateY(${dy}px)`;
    if (ov) ov.style.opacity = String(Math.max(0.35, 1 - dy / (el.offsetHeight || 600)));
  };
  const end = () => {
    if (!live) { armed = false; return; }
    live = armed = false;
    if (shouldClose(dy, performance.now() - t0)) {
      if (calm) { onClose(); return; }
      el.style.transition = 'transform .18s var(--ease)';
      el.style.transform = 'translateY(100%)';
      window.setTimeout(onClose, 170);
    } else reset(true);
  };
  el.addEventListener('touchstart', start, { passive: true });
  el.addEventListener('touchmove', move, { passive: false });
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
  return () => {
    el.removeEventListener('touchstart', start);
    el.removeEventListener('touchmove', move);
    el.removeEventListener('touchend', end);
    el.removeEventListener('touchcancel', end);
  };
}
