'use client';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/i18n';

const PULL = 64;
const MAX = 96;

/** Pull down at the top of Home to refresh, like Instagram (phones only). A ring follows the finger, then spins. */
export function Pull({ onRefresh }: { onRefresh: () => void }) {
  const t = useT();
  const [dy, setDy] = useState(0);
  const [busy, setBusy] = useState(false);
  const go = useRef(onRefresh);
  useEffect(() => { go.current = onRefresh; }, [onRefresh]);
  useEffect(() => {
    let y0 = -1, d = 0, timer = 0;
    const start = (e: TouchEvent) => { y0 = window.scrollY <= 0 && !document.querySelector('[role=dialog]') ? e.touches[0].clientY : -1; d = 0; };
    const move = (e: TouchEvent) => { if (y0 < 0) return; d = Math.max(0, (e.touches[0].clientY - y0) / 2); setDy(Math.min(d, MAX)); };
    const end = () => {
      if (y0 >= 0 && d >= PULL) {
        setBusy(true);
        go.current();
        timer = window.setTimeout(() => setBusy(false), 700);
      }
      y0 = -1; d = 0; setDy(0);
    };
    window.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    return () => {
      window.removeEventListener('touchstart', start); window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end); window.removeEventListener('touchcancel', end); window.clearTimeout(timer);
    };
  }, []);
  const h = busy ? PULL : dy;
  return (
    <div className={'f-pull' + (busy ? ' busy' : '')} style={{ height: h }}>
      {h > 0 && <span className="f-pull-ring" style={busy ? undefined : { transform: `rotate(${dy * 4}deg)`, opacity: Math.min(1, dy / PULL) }} aria-hidden="true" />}
      <span className="e-sr" role="status">{busy ? t('feed.refreshing') : ''}</span>
    </div>
  );
}
