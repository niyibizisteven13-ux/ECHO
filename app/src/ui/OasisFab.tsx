'use client';
import { useRef, useState } from 'react';
import { loadOutbox, loadSeen, type OutMsg } from '@/automation/outbox';
import { emit, useLocal } from '@/lib/bus';
import { OasisMark } from '@/solve/OasisMark';

/** Messages Oasis has planned, newest first. In-app copies are left out: they repeat the WhatsApp text. */
export const useOutbox = () => useLocal(() => loadOutbox().filter((m) => m.channel !== 'inapp'), [] as OutMsg[]);

/** The one Oasis button: the Oasis logo on its own, no ring. A dot shows new planned messages. */
export function OasisButton({ onClick, floating }: { onClick: () => void; floating?: boolean }) {
  const box = useOutbox();
  const seen = useLocal(loadSeen, 0);
  const fresh = box.filter((m) => m.added > seen).length;
  // Each tap replays the logo drawing itself, so opening Oasis always shows its animation.
  const [taps, setTaps] = useState(0);
  return (
    <button type="button" className={'oa-btn' + (floating ? ' float' : '')} onClick={() => { setTaps((n) => n + 1); onClick(); }}
      aria-label={fresh ? `Oasis, ${fresh} new` : 'Oasis'}>
      <OasisMark size={floating ? 44 : 28} replay={taps} />
      {fresh > 0 && <span className="oa-dot" aria-hidden="true">{fresh > 9 ? '9+' : fresh}</span>}
    </button>
  );
}

const POS = 'echo:oasis:pos';
type Pos = { side: 'left' | 'right'; y: number };
const readPos = (): Pos | null => { try { return JSON.parse(localStorage.getItem(POS) ?? 'null'); } catch { return null; } };

/**
 * The floating Oasis button. Drag it anywhere: it snaps to the nearest side and stays there next time.
 * A tap (no drag) opens Oasis. It steps aside while the person scrolls down (`away`).
 */
export function OasisFab({ onOpen, away }: { onOpen: () => void; away?: boolean }) {
  const saved = useLocal(readPos, null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const clampY = (y: number) => Math.max(72, Math.min(window.innerHeight - 150, y));
  // Follow the finger on the whole window, so a fast drag never slips off the button.
  const down = (e: React.PointerEvent) => {
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    dragged.current = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      moved = true; dragged.current = true;
      setDrag({ x: ev.clientX, y: clampY(ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!moved) return;
      const p: Pos = { side: ev.clientX < window.innerWidth / 2 ? 'left' : 'right', y: clampY(ev.clientY) };
      try { localStorage.setItem(POS, JSON.stringify(p)); } catch { /* full */ }
      emit();
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const style: React.CSSProperties = drag
    ? { left: drag.x - 30, top: drag.y - 30, right: 'auto', bottom: 'auto', transition: 'none' }
    : saved ? { top: saved.y - 30, bottom: 'auto', ...(saved.side === 'left' ? { left: 'var(--space-3)', right: 'auto' } : {}) } : {};
  return (
    <div className={'oa-fab' + (away && !drag ? ' away' : '') + (drag ? ' dragging' : '')} style={style} inert={away && !drag}
      onPointerDown={down}
      onClickCapture={(e) => { if (dragged.current) { e.stopPropagation(); dragged.current = false; } }}>
      <OasisButton floating onClick={onOpen} />
    </div>
  );
}

