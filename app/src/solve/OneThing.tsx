'use client';

import { useEffect, useRef, useState } from 'react';
import type { Coach } from '@/brain/coach';
import type { Kit, Problem } from '@/brain/types';
import { record, solveEvents } from '@/automation/outbox';
import { OasisButton, OasisSheet } from '@/ui/Oasis';
import { OasisLoader } from '@/ui/OasisLoader';
import { back, coachContext, initState, kind, money, pct, SOLVE_KEY, type SolveState } from './engine';
import { fetchPostPlan, loadRead } from '@/lib/postPlan';
import { useLocal } from '@/lib/bus';
import dynamic from 'next/dynamic';

// Only a video post's plan shows what Oasis read, so it loads when needed.
const ReadDetails = dynamic(() => import('@/ui/VideoRead').then((m) => m.ReadDetails), { ssr: false });
import { answer, applyResult, autoPlan, oneStep, quiet, type Action } from './one';
import { parseResult, resultText } from '@/brain/agent/parse';
import { hasPhone } from '@/lib/privacy';
import { useRouter } from 'next/navigation';
import { loadTeam, saveTeam } from '@/contributors/data';
import { isPublicIssue } from '@/lib/actions';
import { teamPlan } from '@/contributors/plan';
import { Icon } from '@/ui/Icon';
import { Glyph } from '@/ui/Glyph';

const KEY = SOLVE_KEY;
const WA = (t: string) => 'https://wa.me/?text=' + encodeURIComponent(t);
const CLAUDE = (t: string) => 'https://claude.ai/new?q=' + encodeURIComponent(t);

function Ring({ pct }: { pct: number }) {
  const C = 113.1;
  return (
    <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="none" stroke="var(--scene-line)" strokeWidth="3" />
      <circle className="ring" cx="22" cy="22" r="18" fill="none" stroke="var(--scene-text)" strokeWidth="3" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 22 22)" />
      <path d="M16 16 28 28M28 16 16 28" stroke="var(--scene-text)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** A bottom sheet. Tap outside or × to close. */
function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="csheet" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="cpanel" onClick={(e) => e.stopPropagation()}>
        <div className="chead"><b>{title}</b><button type="button" className="cclose" aria-label="Close" onClick={onClose}>×</button></div>
        {children}
      </div>
    </div>
  );
}

function PlanView({ k, id }: { k: Kit; id: string }) {
  const read = useLocal(() => loadRead(id)?.read ?? null, null, [id]);
  const rows: Array<[string, string, string | undefined]> = [
    ['👥', 'Who', k.who],
    ['💡', 'Fix', k.idea.title],
    ['🏷️', 'Name', k.name],
    ['💵', 'Price', k.price ? money(k.price) : undefined],
    ['⚠️', 'Risk', k.risk],
  ];
  return (
    <>
      <ul className="o1plan">{rows.filter((r) => r[2]).map(([i, a, b]) => <li key={a}><span aria-hidden="true"><Glyph e={i} size={20} /></span><small>{a}</small><b>{b}</b></li>)}</ul>
      {read ? <><h3 className="oa-h">From the video</h3><p>{read.summary}</p><ReadDetails r={read} /></>
        : <p className="cnote">{k.fallback ? 'Starter plan. ' : ''}Oasis is AI and can be wrong.</p>}
    </>
  );
}

function CoachView({ coach, busy }: { coach: Coach | null; busy: boolean }) {
  if (!coach) return busy ? <OasisLoader size={64} /> : <p className="cbusy">Oasis is offline.</p>;
  return (
    <>
      <ol className="cacts">{coach.actions.map((a, i) => <li key={i}>{a}</li>)}</ol>
      {coach.risk && <p className="o1risk"><span aria-hidden="true"><Glyph e="⚠️" /></span>{coach.risk}</p>}
      <p className="cnote">{coach.note}</p>
    </>
  );
}

function ActionButton({ a }: { a: Action }) {
  const href = a.kind === 'claude' ? CLAUDE(a.text) : WA(a.text);
  return (
    <a className="o1act" href={href} target="_blank" rel="noopener noreferrer">
      <span aria-hidden="true"><Glyph e={a.kind === 'claude' ? '✨' : '➤'} size={22} /></span>{a.label}
    </a>
  );
}

/** Skip the taps: tell Oasis what happened in a few words and it counts and moves on. */
function TellOasis({ onResult }: { onResult: (text: string) => string | null }) {
  const [t, setT] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const send = () => {
    const q = t.trim();
    if (!q) return;
    if (hasPhone(q)) { setMsg({ ok: false, text: 'Remove the phone number.' }); return; }
    const done = onResult(q);
    setMsg(done ? { ok: true, text: `Added: ${done}` } : { ok: false, text: 'Try: 3 said yes, 1 no · sold 2 at 500' });
    if (done) setT('');
  };
  return (
    <form className="o1tell" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <input value={t} maxLength={160} placeholder="Tell Oasis what happened" aria-label="Tell Oasis what happened" onChange={(e) => { setT(e.target.value); setMsg(null); }} />
      <button type="submit" aria-label="Send" disabled={!t.trim()}><Icon name="arrowUp" size={18} /></button>
      {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.ok && <Icon name="check" size={14} />}{msg.text}</p>}
    </form>
  );
}

/**
 * The Solve path, one thing per screen. Oasis plans, writes, counts and decides.
 * The person taps one button, then taps what happened.
 */
export function OneThing({ problem, id, onClose }: { problem: Problem; id: string; onClose: () => void }) {
  const router = useRouter();
  const [s, setS] = useState<SolveState | null>(null);
  const [sheet, setSheet] = useState<'plan' | 'coach' | 'msg' | null>(null);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const asked = useRef(false);

  useEffect(() => {
    let st: SolveState | null = null;
    try { const raw = localStorage.getItem(KEY(id)); if (raw) st = JSON.parse(raw); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS(st ?? initState(problem));
  }, [id, problem]);
  useEffect(() => { if (s) { try { localStorage.setItem(KEY(id), JSON.stringify(s)); } catch { /* ignore */ } } }, [s, id]);

  // Each step can trigger messages (docs/AUTOMATION.md). Oasis plans them with the WhatsApp rules; nothing is sent yet.
  const prev = useRef<SolveState | null>(null);
  useEffect(() => {
    if (!s) return;
    if (prev.current && prev.current !== s) record(solveEvents(id, problem, prev.current, s, Date.now()), problem.title);
    prev.current = s;
  }, [s, id, problem]);

  // Oasis builds the plan and accepts it by itself. The person never sees a form.
  const needKit = !!s && kind(s) === 'auto' && !s.kit && !s.done;
  useEffect(() => {
    if (!needKit || asked.current) return;
    asked.current = true;
    // Usually ready already: Oasis planned at posting. If not, the same server step runs now (and reads the video).
    fetchPostPlan({ ...problem, id, at: 0 })
      .then((j) => { if (j) setS((x) => (x ? autoPlan(x, j.kit) : x)); else setOffline(true); });
  }, [needKit, problem, id]);

  if (!s) return null;
  const k = kind(s);
  const tell = (text: string) => {
    const r = parseResult(text);
    if (!r) return null;
    setS((x) => (x ? applyResult(x, r) : x));
    return resultText(r);
  };
  const st = oneStep(s, problem);
  const askCoach = () => {
    setSheet('coach'); setCoach(null); setBusy(true);
    fetch('/api/oasis/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ problem, context: coachContext(s, problem) }) })
      .then((r) => r.json()).then((j) => setCoach((j.coach as Coach) ?? null)).catch(() => setCoach(null)).finally(() => setBusy(false));
  };

  return (
    <div className="solve o1" style={{ ['--sc' as string]: 'var(--color-solve)' }}>
      <div className="o1top">
        <button type="button" className="scx" aria-label={`Close, ${pct(s)}% done`} onClick={onClose}><Ring pct={s.done ? 100 : pct(s)} /></button>
        <div className="o1dots" aria-hidden="true">{s.plan.map((_, i) => <i key={i} className={s.done || i < s.pi ? 'd' : i === s.pi ? 'n' : ''} />)}</div>
        <OasisButton onClick={askCoach} />
      </div>

      <main className="o1main" key={k + s.pi + (s.done ? 'x' : '')}>
        <div className={'o1icon' + (st.wait ? ' wait' : '')} aria-hidden="true"><Glyph e={st.wait ? '✨' : st.icon} size={96} /></div>
        <h1 className="o1title">{st.wait && offline ? 'Oasis is offline' : st.title}</h1>

        {st.action && <ActionButton a={st.action} />}
        {st.action?.kind === 'whatsapp' && <button type="button" className="o1peek" onClick={() => setSheet('msg')}>See message</button>}

        {st.answers.length > 0 && (
          <div className={'o1ans n' + st.answers.length} role="group" aria-label="What happened">
            {st.answers.map((a) => (
              <button key={a.id} type="button" className="o1tile" onClick={() => setS((x) => (x ? answer(x, a.id) : x))}>
                <span className="e" aria-hidden="true"><Glyph e={a.icon} size={40} /></span>
                <b>{a.label}</b>
                {a.count !== undefined && <span className="c">{a.count}</span>}
              </button>
            ))}
          </div>
        )}
        {st.quiet && <button type="button" className="o1peek" onClick={() => setS((x) => (x ? quiet(x) : x))}>{st.quiet.label}</button>}
        {s.done && <button type="button" className="o1act" onClick={onClose}><span aria-hidden="true"><Glyph e="✓" /></span>Close</button>}
        {!s.done && !st.wait && <TellOasis onResult={tell} />}
        {!s.done && (
          <nav className="o1help" aria-label="Get help">
            <button type="button" onClick={() => { const t = loadTeam(id); if (!t || t.mode !== 'team') saveTeam(id, teamPlan(problem, 'team')); router.push('/team/' + id); }}><Icon name="users" size={16} />Team</button>
            <button type="button" onClick={() => router.push('/help/ask/' + id)}><Icon name="handshake" size={16} />Pay a helper</button>
            {isPublicIssue(problem) && <button type="button" onClick={() => router.push('/report/' + id)}><Icon name="building" size={16} />Report</button>}
          </nav>
        )}
      </main>

      <footer className="o1foot">
        {s.pi > 0 && !s.done ? <button type="button" className="o1back" aria-label="Back" onClick={() => setS((x) => (x ? back(x) : x))}>‹</button> : <span />}
        {st.oasis.length > 0 && (
          <div className="o1did" aria-label="Oasis did">
            <span className="o1by">Oasis</span>
            {st.oasis.map((d) => d.href
              ? <a key={d.label} className="o1tick" href={d.href} target="_blank" rel="noopener noreferrer"><span aria-hidden="true"><Glyph e={d.icon} size={16} /></span>{d.label}</a>
              : d.sheet
              ? <button key={d.label} type="button" className="o1tick" onClick={() => setSheet(d.sheet!)}><span aria-hidden="true"><Glyph e={d.icon} size={16} /></span>{d.label}</button>
              : <span key={d.label} className="o1tick"><span aria-hidden="true"><Glyph e={d.icon} size={16} /></span>{d.label}</span>)}
          </div>
        )}
      </footer>

      {sheet === 'plan' && s.kit && <Panel title="Oasis plan" onClose={() => setSheet(null)}><PlanView k={s.kit} id={id} /></Panel>}
      {sheet === 'coach' && <OasisSheet onClose={() => setSheet(null)}><h3 className="oa-h">Next</h3><CoachView coach={coach} busy={busy} /></OasisSheet>}
      {sheet === 'msg' && st.action && <Panel title="Message by Oasis" onClose={() => setSheet(null)}><p className="o1msg">{st.action.text}</p><p className="cnote">Oasis is AI and can be wrong.</p></Panel>}
    </div>
  );
}
