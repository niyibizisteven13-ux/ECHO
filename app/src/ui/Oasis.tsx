'use client';
import { useEffect, useRef, useState } from 'react';
import { markSeen, whenText, type OutMsg } from '@/automation/outbox';
import { hasPhone } from '@/lib/privacy';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { Action, AgentReply } from '@/brain/agent/types';
import { Icon, type IconName } from '@/ui/Icon';
import { runAction, snapshot } from './oasisAgent';
import { OasisMark } from '@/solve/OasisMark';
import { useOutbox } from './OasisFab';

export { OasisButton, OasisFab, useOutbox } from './OasisFab';
import { OasisLoader } from './OasisLoader';
import { Glyph } from '@/ui/Glyph';
import { useSwipeClose } from './useSwipeClose';

const CH: Record<OutMsg['channel'], [string, string]> = {
  whatsapp: ['💬', 'WhatsApp'], email: ['✉️', 'Email'], telegram: ['✈️', 'Telegram'], inapp: ['🔔', 'In app'],
};

type Turn = { id: number; who: 'me' | 'oasis'; text: string; note?: string; reply?: AgentReply };

const ACT_ICON: Record<Action['kind'], IconName> = {
  open: 'chev', metoo: 'metoo', save: 'bookmark', draft_post: 'edit', start_solve: 'bolt', ask_helper: 'users', record: 'check', remember: 'bulb', copy: 'receipt',
};

/** Under an Oasis answer: small ticks for what it did, one button per change (nothing changes until a tap), then sources. */
function ReplyParts({ reply, onAct, done }: { reply: AgentReply; onAct: (a: Action) => void; done: Set<string> }) {
  return (
    <>
      {reply.did.length > 0 && (
        <ul className="oc-did" aria-label="What Oasis did">
          {reply.did.map((d) => <li key={d}><Icon name="check" size={14} />{d}</li>)}
        </ul>
      )}
      {reply.actions.length > 0 && (
        <div className="oc-acts">
          {reply.actions.map((a) => (
            <button key={a.id} type="button" className={'e-btn sm' + (a.kind === 'start_solve' ? ' oc-solve' : '')} disabled={done.has(a.id)} onClick={() => onAct(a)}>
              <Icon name={done.has(a.id) ? 'check' : ACT_ICON[a.kind]} size={16} />{a.label}
            </button>
          ))}
        </div>
      )}
      {reply.sources.length > 0 && (
        <p className="oc-src">Sources: {reply.sources.map((s, i) => <span key={s.route}>{i > 0 && ' · '}{s.route.startsWith('https://') ? <a href={s.route} target="_blank" rel="noopener noreferrer">{s.title}</a> : <Link href={s.route}>{s.title}</Link>}</span>)}</p>
      )}
    </>
  );
}

/**
 * Ask Oasis anything, or ask it to do something: one box and a send arrow, like Claude. No sample prompts.
 * Oasis reads Echo and offers changes as buttons; a change happens only when the person taps it.
 */
export function Composer({ onClose, screen, auto }: { onClose?: () => void; screen?: string; auto?: string }) {
  const router = useRouter();
  const here = usePathname() ?? '/';
  const path = screen ?? here;
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [turns, busy]);
  const grow = () => { const t = box.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; } };
  const act = (a: Action) => {
    if (a.kind === 'copy') { void navigator.clipboard?.writeText(a.copy ?? '').catch(() => {}); setDone((d) => new Set(d).add(a.id)); return; }
    const to = runAction(a);
    setDone((d) => new Set(d).add(a.id));
    if (a.kind !== 'metoo' && a.kind !== 'save' && a.kind !== 'record' && a.kind !== 'remember') { onClose?.(); router.push(to); }
  };
  const send = () => {
    const q = text.trim();
    if (!q || busy) return;
    if (hasPhone(q)) { setErr('Remove the phone number. Oasis never needs it.'); return; }
    setText('');
    requestAnimationFrame(grow);
    void ask(q, turns);
  };
  const ask = async (q: string, before: Turn[]) => {
    setErr(''); setBusy(true);
    const mine: Turn = { id: Date.now(), who: 'me', text: q };
    setTurns((x) => [...x, mine]);
    try {
      const history = [...before, mine].slice(-10).map((t) => ({ role: t.who === 'me' ? 'user' : 'assistant', text: t.text }));
      const r = await fetch('/api/oasis/agent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ turns: history, snapshot: snapshot(path) }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? 'Oasis could not answer.');
      else setTurns((x) => [...x, { id: Date.now() + 1, who: 'oasis', text: j.reply.text, note: j.reply.note, reply: j.reply }]);
    } catch { setErr('Oasis is offline. Try again.'); }
    setBusy(false);
  };
  // Opened from a post: Oasis reads it and answers at once, so the person does not have to type.
  const started = useRef(false);
  useEffect(() => {
    if (!auto || started.current) return;
    started.current = true;
    void ask(auto, []);
    // Only once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  return (
    <div className="oc">
      {!turns.length && !busy && !auto && (
        <div className="oc-hello">
          <p>What are you working on?</p>
          <Link href="/oasis" onClick={() => onClose?.()}>What Oasis can do</Link>
        </div>
      )}
      {turns.length > 0 && (
        <ol className="oc-log" aria-label="Conversation with Oasis">
          {turns.map((t) => (
            <li key={t.id} className={'oc-turn ' + t.who}>
              {t.who === 'oasis' && <span className="oc-av" aria-hidden="true"><OasisMark size={18} /></span>}
              <div>
                <p>{t.text}</p>
                {t.reply && <ReplyParts reply={t.reply} onAct={act} done={done} />}
              </div>
            </li>
          ))}
        </ol>
      )}
      {busy && <OasisLoader size={32} />}
      <div ref={end} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <form className="oc-box" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea ref={box} value={text} rows={1} maxLength={500} placeholder="Ask Oasis" aria-label="Ask Oasis"
          onChange={(e) => { setText(e.target.value); setErr(''); grow(); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button type="submit" className="oc-send" aria-label="Send" disabled={!text.trim() || busy}><Icon name="arrowUp" size={20} /></button>
      </form>
      <p className="oc-hint">Oasis is AI and can be wrong. Check before you act.</p>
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
export function OasisSheet({ onClose, children, screen, auto }: { onClose: () => void; children?: React.ReactNode; screen?: string; auto?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwipeClose(ref, onClose);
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
        {!screen && <Outbox />}
        <Composer onClose={onClose} screen={screen} auto={auto} />
      </div>
    </div>
  );
}
