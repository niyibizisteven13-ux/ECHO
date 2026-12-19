'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { loadOutbox, loadSeen, markSeen, whenText, type OutMsg } from '@/automation/outbox';
import { useLocal } from '@/lib/bus';
import { OasisMark } from '@/solve/OasisMark';
import { Glyph } from '@/ui/Glyph';

const CH: Record<OutMsg['channel'], [string, string]> = {
  whatsapp: ['💬', 'WhatsApp'], email: ['✉️', 'Email'], telegram: ['✈️', 'Telegram'], inapp: ['🔔', 'In app'],
};

/** Messages Oasis has planned, newest first. In-app copies are left out: they repeat the WhatsApp text. */
export const useOutbox = () => useLocal(() => loadOutbox().filter((m) => m.channel !== 'inapp'), [] as OutMsg[]);

/** The one Oasis button. The real Oasis logo appears here and nowhere else. A dot shows new planned messages. */
export function OasisButton({ onClick, floating }: { onClick: () => void; floating?: boolean }) {
  const box = useOutbox();
  const seen = useLocal(loadSeen, 0);
  const fresh = box.filter((m) => m.added > seen).length;
  return (
    <button type="button" className={'oa-btn' + (floating ? ' float' : '')} onClick={onClick}
      aria-label={fresh ? `Oasis, ${fresh} new` : 'Oasis'}>
      <OasisMark size={floating ? 30 : 28} />
      {fresh > 0 && <span className="oa-dot" aria-hidden="true">{fresh > 9 ? '9+' : fresh}</span>}
    </button>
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
  if (!box.length) return (
    <div className="oa-empty">
      <p>Post a problem. Oasis writes and times every message.</p>
      <Link href="/new" className="e-btn sm">Post</Link>
    </div>
  );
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
        <div className="oa-head"><h2>Oasis</h2><button type="button" className="e-ibtn" onClick={onClose} aria-label="Close">×</button></div>
        {children}
        <Outbox />
        <p className="oa-note">Oasis is AI and can be wrong.</p>
      </div>
    </div>
  );
}
