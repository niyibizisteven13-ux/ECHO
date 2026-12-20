'use client';
import { useEffect, useRef, useState } from 'react';
import { loadOutbox, loadSeen, markSeen, whenText, type OutMsg } from '@/automation/outbox';
import { emit, useLocal } from '@/lib/bus';
import { hasPhone } from '@/lib/privacy';
import { Icon } from '@/ui/Icon';
import { OasisMark } from '@/solve/OasisMark';
import { Glyph } from '@/ui/Glyph';

const CH: Record<OutMsg['channel'], [string, string]> = {
  whatsapp: ['💬', 'WhatsApp'], email: ['✉️', 'Email'], telegram: ['✈️', 'Telegram'], inapp: ['🔔', 'In app'],
};

/** Messages Oasis has planned, newest first. In-app copies are left out: they repeat the WhatsApp text. */
export const useOutbox = () => useLocal(() => loadOutbox().filter((m) => m.channel !== 'inapp'), [] as OutMsg[]);

/** The one Oasis button: the Oasis logo on its own, no ring. A dot shows new planned messages. */
export function OasisButton({ onClick, floating }: { onClick: () => void; floating?: boolean }) {
  const box = useOutbox();
  const seen = useLocal(loadSeen, 0);
  const fresh = box.filter((m) => m.added > seen).length;
  return (
    <button type="button" className={'oa-btn' + (floating ? ' float' : '')} onClick={onClick}
      aria-label={fresh ? `Oasis, ${fresh} new` : 'Oasis'}>
      <OasisMark size={floating ? 32 : 28} />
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

/** Oasis is thinking: its frame, circle and arches draw themselves, again and again. */
export function OasisSpinner({ label = 'Oasis is thinking' }: { label?: string }) {
  return (
    <span className="oa-spin" role="status" aria-live="polite">
      <svg viewBox="0 0 240 240" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="square" strokeLinejoin="miter">
        <path className="oa-spin-f" pathLength={100} d="M28 120L28 212L212 212L212 120" />
        <circle className="oa-spin-c" pathLength={100} cx="120" cy="120" r="92" />
        <path className="oa-spin-a" pathLength={100} d="M51 200L51 92A55 55 0 0 1 161 92" />
        <path className="oa-spin-b" pathLength={100} d="M79 92A55 55 0 0 1 189 92L189 200" />
      </svg>
      <span>{label}</span>
    </span>
  );
}

type Turn = { id: number; who: 'me' | 'oasis'; text: string; note?: string };

/** Ask Oasis anything: one box and a send arrow, like Claude. No sample prompts. Practice: answers stay on this phone. */
export function Composer() {
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [turns, busy]);
  const grow = () => { const t = box.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; } };
  const send = async () => {
    const q = text.trim();
    if (!q || busy) return;
    if (hasPhone(q)) { setErr('Remove the phone number. Oasis never needs it.'); return; }
    setErr(''); setText(''); setBusy(true);
    requestAnimationFrame(grow);
    setTurns((x) => [...x, { id: Date.now(), who: 'me', text: q }]);
    try {
      const r = await fetch('/api/oasis/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? 'Oasis could not answer.');
      else setTurns((x) => [...x, { id: Date.now() + 1, who: 'oasis', text: j.answer.text, note: j.answer.note }]);
    } catch { setErr('Oasis is offline. Try again.'); }
    setBusy(false);
  };
  return (
    <div className="oc">
      {turns.length > 0 && (
        <ol className="oc-log" aria-label="Conversation with Oasis">
          {turns.map((t) => (
            <li key={t.id} className={'oc-turn ' + t.who}>
              {t.who === 'oasis' && <span className="oc-av" aria-hidden="true"><OasisMark size={18} /></span>}
              <div><p>{t.text}</p>{t.note && <small>{t.note}</small>}</div>
            </li>
          ))}
        </ol>
      )}
      {busy && <OasisSpinner />}
      <div ref={end} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <form className="oc-box" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <textarea ref={box} value={text} rows={1} maxLength={500} placeholder="Ask Oasis" aria-label="Ask Oasis"
          onChange={(e) => { setText(e.target.value); setErr(''); grow(); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} />
        <button type="submit" className="oc-send" aria-label="Send" disabled={!text.trim() || busy}><Icon name="arrowUp" size={20} /></button>
      </form>
    </div>
  );
}

function Row({ m, now }: { m: OutMsg; now: number }) {
  const [ic, ch] = CH[m.channel];
  const to = m.template === 'mentor_handoff' ? 'To a mentor' : 'To you';
  return (
    <li className="oa-row">
      <details>
        <summary>
          <span className="oa-ic" aria-hidden="true"><Glyph e={ic} size={22} /></span>
          <span className="oa-sum"><b>{ch} · {whenText(m.sendAt, now)}</b><small>{to} · {m.title}</small></span>
        </summary>
        <p className="oa-text">{m.text}</p>
        {m.template24h && <p className="oa-tag">Approved WhatsApp template</p>}
      </details>
    </li>
  );
}

/** "Might be sent as": what Oasis will send and when, with the WhatsApp rules applied. Practice only. */
export function Outbox() {
  const box = useOutbox();
  const [now] = useState(() => Date.now());
  if (!box.length) return null;
  return (
    <>
      <h3 className="oa-h">Will send</h3>
      <ul className="oa-list">{box.slice(0, 12).map((m) => <Row key={m.id} m={m} now={now} />)}</ul>
      <p className="oa-rules"><span aria-hidden="true"><Glyph e="🧪" /></span>Practice: nothing is sent yet. Quiet 20:00–07:00, 1 nudge a day, STOP ends it.</p>
    </>
  );
}

/** The Oasis panel: optional help for this screen on top, then what Oasis will send. */
export function OasisSheet({ onClose, children }: { onClose: () => void; children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    markSeen();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', k);
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, []);
  return (
    <div className="e-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="e-sh oa-sh" role="dialog" aria-modal="true" aria-label="Oasis" ref={ref}>
        <div className="e-grab" />
        <div className="oa-head"><h2><OasisMark size={24} />Oasis</h2><button type="button" className="e-ibtn" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button></div>
        {children}
        <Outbox />
        <Composer />
        <p className="oa-note">Oasis is AI and can be wrong.</p>
      </div>
    </div>
  );
}
