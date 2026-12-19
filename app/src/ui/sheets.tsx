'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { problemModel } from '@/brain/model';
import { nextRung, originText, ORIGIN_LABEL } from '@/evidence/score';
import type { Evidence, Frequency, Origin } from '@/evidence/types';
import { loadMe, saveMe, type StoredProblem } from '@/lib/problems';
import { hasPhone } from '@/lib/privacy';
import { loadTeam, saveTeam } from '@/contributors/data';
import { teamPlan } from '@/contributors/plan';
import { Ladder, Meters } from './Meters';
import { addOffer, OFFER_LABEL, PITCH_WARNING, type OfferKind } from '@/lib/offers';
import { Sheet } from './Sheet';
import { usePost } from './usePost';
import { Em, Glyph } from '@/ui/Glyph';

/** Big tap tiles: an emoji and one or two words. */
export function Tiles({ items, label }: { items: Array<{ e: string; t: string; on?: boolean; go: () => void }>; label: string }) {
  return (
    <div className={'t-grid n' + items.length} role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.t} type="button" className={'t-tile' + (x.on ? ' on' : '')} aria-pressed={x.on} onClick={x.go}>
          <span className="e" aria-hidden="true"><Glyph e={x.e} size={40} /></span><b>{x.t}</b>
        </button>
      ))}
    </div>
  );
}

export function SolveSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const r = useRouter();
  const go = (mode: 'alone' | 'team') => {
    const cur = loadTeam(p.id);
    if (!cur || cur.mode !== mode) saveTeam(p.id, teamPlan(p, mode));
    r.push(mode === 'alone' ? '/solve/' + p.id : '/team/' + p.id);
  };
  return (
    <Sheet title="Solve it" onClose={onClose}>
      <Tiles label="How" items={[{ e: '🙋', t: 'Alone', go: () => go('alone') }, { e: '👥', t: 'With a team', go: () => go('team') }, { e: '💵', t: 'Pay a helper', go: () => r.push('/help/ask/' + p.id) }]} />
      <p className="t-note"><Em>{"✨ Oasis makes the plan."}</Em></p>
    </Sheet>
  );
}

const FREQ: Array<[Frequency, string, string]> = [['daily', '📅', 'Daily'], ['weekly', '🗓️', 'Weekly'], ['monthly', '🌙', 'Monthly'], ['rare', '🐢', 'Rarely']];

/** Add proof, one question per screen. */
export function EvidenceSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [freq, setFreq] = useState<Frequency>('weekly');
  const [alt, setAlt] = useState('');
  const [test, setTest] = useState(false);
  const [err, setErr] = useState('');
  const save = (happens: boolean, pay: boolean) => {
    const m = loadMe(p.id);
    saveMe(p.id, { ...m, experienced: happens, answers: { happens, frequency: freq, alternative: alt.trim().slice(0, 140), wouldTest: test, wouldPay: pay } });
    setStep(9);
  };
  const Q: Array<{ t: string; body: React.ReactNode }> = [
    { t: 'Happens to you?', body: <Tiles label="Happens to you?" items={[{ e: '🙋', t: 'Yes', go: () => setStep(1) }, { e: '🙅', t: 'No', go: () => save(false, false) }]} /> },
    { t: 'How often?', body: <Tiles label="How often?" items={FREQ.map(([k, e, t]) => ({ e, t, on: freq === k, go: () => { setFreq(k); setStep(2); } }))} /> },
    { t: 'What do you do now?', body: (<>
      <input className="e-in t-in" value={alt} maxLength={140} autoFocus aria-label="What do you do now?" placeholder="A few words" onChange={(e) => { setAlt(e.target.value); setErr(''); }} />
      {err && <p className="e-err">{err}</p>}
      <button type="button" className="e-btn pri wide" style={{ marginTop: 12 }} onClick={() => { if (hasPhone(alt)) { setErr('Remove the phone number.'); return; } setStep(3); }}>Next</button>
    </>) },
    { t: 'Would you try a fix?', body: <Tiles label="Would you try a fix?" items={[{ e: '👍', t: 'Yes', go: () => { setTest(true); setStep(4); } }, { e: '👎', t: 'No', go: () => { setTest(false); setStep(4); } }]} /> },
    { t: 'Would you pay?', body: <Tiles label="Would you pay?" items={[{ e: '💵', t: 'Yes', go: () => save(true, true) }, { e: '🚫', t: 'No', go: () => save(true, false) }]} /> },
  ];
  if (step === 9) return (
    <Sheet title="Counted" onClose={onClose}>
      <div className="t-done" aria-hidden="true"><Em>{"✅"}</Em></div>
      <button className="e-btn pri wide" onClick={onClose}>Done</button>
    </Sheet>
  );
  const q = Q[step];
  return (
    <Sheet title={q.t} sub={`${step + 1} / ${Q.length}`} onClose={onClose}>{q.body}</Sheet>
  );
}

const STATUS_TITLE: Record<string, string> = { REPORTED: 'Reported', 'EARLY EVIDENCE': 'Early proof', CONFIRMED: 'Confirmed', 'STRONG EVIDENCE': 'Strong proof' };

/** Everything Oasis knows about a report, behind one tap. */
export function ProofSheet({ p, onAdd, onClose }: { p: StoredProblem; onAdd: () => void; onClose: () => void }) {
  const { ev, sol, conf, biz, solv, status, stop, origin } = usePost(p);
  const [src, setSrc] = useState(false);
  const n = nextRung(ev, sol);
  if (src) return <SourcesSheet p={p} ev={ev} origin={origin} onClose={() => setSrc(false)} />;
  const rows: Array<[string, string, string]> = [
    ['👥', 'Who', problemModel(p).who],
    ['🔁', 'Now', ev.alternative ?? '?'],
    ['🙋', 'Have it', String(ev.affected)],
    ['🗣️', 'Talks', String(ev.interviews)],
    ['💵', 'Would pay', String(ev.wouldPay)],
  ];
  return (
    <Sheet title={STATUS_TITLE[status] ?? status} onClose={onClose}>
      <ul className="p-rows">{rows.map(([e, a, b]) => <li key={a}><span aria-hidden="true"><Glyph e={e} size={20} /></span><small>{a}</small><b>{b}</b></li>)}</ul>
      <Meters conf={conf} biz={biz} sol={solv} />
      <div style={{ marginTop: 12 }}><Ladder e={ev} s={sol} /></div>
      <p className="t-note"><Em>{stop.stop ? `🛑 ${stop.reason}` : n ? `➡️ ${n.label}` : '✅ All proven'}</Em></p>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className="e-btn pri" style={{ flex: 1 }} onClick={onAdd}><Em>{"➕ Add proof"}</Em></button>
        <button className="e-btn" onClick={() => setSrc(true)}><Em>{"📎 Sources"}</Em></button>
      </div>
    </Sheet>
  );
}

export function SourcesSheet({ p, ev, origin, onClose }: { p: StoredProblem; ev: Evidence; origin: Origin; onClose: () => void }) {
  const [text, setText] = useState(loadMe(p.id).correction ?? '');
  const [saved, setSaved] = useState(false);
  const safe = p.source?.url && /^https:\/\//.test(p.source.url) ? p.source.url : null;
  const save = () => { saveMe(p.id, { ...loadMe(p.id), correction: text.trim().slice(0, 300) || undefined }); setSaved(true); };
  return (
    <Sheet title="Sources" onClose={onClose}>
      <ul className="p-rows">
        <li><span aria-hidden="true"><Glyph e="🏷️" /></span><small>Type</small><b>{ORIGIN_LABEL[origin]}</b></li>
        <li><span aria-hidden="true"><Glyph e="📎" /></span><small>From</small><b>{p.source ? (safe ? <a href={safe} target="_blank" rel="noopener noreferrer" className="e-link">{p.source.name}</a> : p.source.name) : p.origin === 'direct' ? 'The person' : originText(origin, ev)}</b></li>
        <li><span aria-hidden="true"><Glyph e="✏️" /></span><small>Fixes</small><b>{ev.corrections}</b></li>
      </ul>
      <textarea className="e-in" style={{ marginTop: 12 }} value={text} maxLength={300} aria-label="Something wrong?" placeholder="Something wrong?" onChange={(e) => { setText(e.target.value); setSaved(false); }} />
      <button className="e-btn pri wide" style={{ marginTop: 12 }} onClick={save}><Em>{saved ? '✅ Sent' : 'Send fix'}</Em></button>
    </Sheet>
  );
}

export const who = (p: StoredProblem) => problemModel(p).who;

import { Tick } from './Tick';
export function TickSheet({ onClose }: { onClose: () => void }) {
  const row = (t: string, d: string) => <div className="e-row" style={{ display: 'block', padding: '12px 0' }}><b style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Tick size={18} />{t}</b><p className="e-p" style={{ marginTop: 4 }}>{d}</p></div>;
  return (
    <Sheet title="What the blue tick means" onClose={onClose}>
      {row('Verified person', 'A person at Echo checked their documents against their profile. Contributors cannot give themselves the tick.')}
      {row('Verified source', 'Echo confirmed who runs this organization, publication or account.')}
      {row('Verified problem', 'Many affected people confirmed it and the evidence is strong. It is not about popularity.')}
      <p className="e-p" style={{ marginTop: 10, fontSize: 13 }}>Posts marked Sample are examples. No sample carries a real verification.</p>
    </Sheet>
  );
}

export function BackSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const [kind, setKind] = useState<OfferKind>('skills');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const submit = () => {
    if (hasPhone(note)) { setErr('Please remove phone numbers. Echo never stores them.'); return; }
    addOffer(p.id, { kind, amount: kind === 'money' ? Math.min(50000000, +amount || 0) || undefined : undefined, note: note.trim().slice(0, 200) || undefined, at: Date.now() });
    setDone(true);
  };
  if (done) return (
    <Sheet title="Offer saved" onClose={onClose}>
      <p className="e-p">Your offer is saved on this device. It reaches the idea owner when accounts launch. Echo does not hold or move money, so agree terms in writing before any money changes hands.</p>
      <button className="e-btn pri wide" style={{ marginTop: 16 }} onClick={onClose}>Done</button>
    </Sheet>
  );
  return (
    <Sheet title="Back this idea" sub={p.title} onClose={onClose}>
      <div className="e-f" style={{ padding: 0 }}>
        <div className="e-fl">How can you help?<div className="e-seg">{(Object.keys(OFFER_LABEL) as OfferKind[]).map((k) => <button key={k} type="button" className={'e-btn sm' + (kind === k ? ' on' : '')} aria-pressed={kind === k} onClick={() => setKind(k)}>{OFFER_LABEL[k]}</button>)}</div></div>
        {kind === 'money' && <label className="e-fl">About how much? (RWF, optional)<input className="e-in" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} /></label>}
        <label className="e-fl">A short note (optional)<input className="e-in" value={note} maxLength={200} onChange={(e) => { setNote(e.target.value); setErr(''); }} placeholder="What you can offer and when" /></label>
        <div className="e-banner" role="note">{PITCH_WARNING}</div>
        {err && <p className="e-err">{err}</p>}
        <button className="e-btn pri wide" onClick={submit}>Save my offer</button>
      </div>
    </Sheet>
  );
}
