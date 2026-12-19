'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { problemModel } from '@/brain/model';
import { originText, ORIGIN_LABEL } from '@/evidence/score';
import type { Evidence, Frequency, Origin } from '@/evidence/types';
import { loadMe, saveMe, type StoredProblem } from '@/lib/problems';
import { hasPhone } from '@/lib/privacy';
import { loadTeam, saveTeam } from '@/contributors/data';
import { teamPlan } from '@/contributors/plan';
import { addOffer, OFFER_LABEL, PITCH_WARNING, type OfferKind } from '@/lib/offers';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

export function SolveSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const r = useRouter();
  const tp = teamPlan(p, 'team');
  const hrs = tp.assignments.reduce((n, a) => n + a.hours, 0);
  const go = (mode: 'alone' | 'team') => {
    const cur = loadTeam(p.id);
    if (!cur || cur.mode !== mode) saveTeam(p.id, teamPlan(p, mode));
    r.push(mode === 'alone' ? '/solve/' + p.id : '/team/' + p.id);
  };
  return (
    <Sheet title="How would you like to solve this?" sub={p.title} onClose={onClose}>
      <button className="e-opt" onClick={() => go('alone')}>
        <span className="ic"><Icon name="user" /></span>
        <span><b>Work independently</b><small>Oasis prepares the plan, the first test and your next action.</small><i className="e-meta"><em>Start now</em><em>5 steps</em><em>You lead</em></i></span>
      </button>
      <button className="e-opt" onClick={() => go('team')}>
        <span className="ic"><Icon name="users" /></span>
        <span><b>Build a contributor team</b><small>Oasis lists the skills and time needed. You approve before anyone is invited.</small><i className="e-meta"><em>{tp.assignments.length} assignments</em><em>~{hrs}h of help</em><em>~{tp.weeks} weeks</em><em>Volunteers</em></i></span>
      </button>
    </Sheet>
  );
}

const FREQ: Array<[Frequency, string]> = [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['rare', 'Rarely']];

export function EvidenceSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const [happens, setHappens] = useState<boolean | null>(null);
  const [freq, setFreq] = useState<Frequency>('weekly');
  const [alt, setAlt] = useState('');
  const [test, setTest] = useState<boolean | null>(null);
  const [pay, setPay] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const yn = (v: boolean | null, set: (b: boolean) => void, label: string) => (
    <div className="e-fl">{label}<div className="e-seg" role="group" aria-label={label}>
      <button type="button" className={'e-btn sm' + (v === true ? ' on' : '')} onClick={() => set(true)}>Yes</button>
      <button type="button" className={'e-btn sm' + (v === false ? ' on' : '')} onClick={() => set(false)}>No</button>
    </div></div>
  );
  const submit = () => {
    if (hasPhone(alt)) { setErr('Please remove phone numbers. Echo never stores them.'); return; }
    const m = loadMe(p.id);
    saveMe(p.id, { ...m, experienced: happens === true, answers: { happens: happens === true, frequency: freq, alternative: alt, wouldTest: test === true, wouldPay: pay === true } });
    setDone(true);
  };
  if (done) return (
    <Sheet title="Thank you" onClose={onClose}>
      <p className="e-p">Your answers are counted once. They stay on this device until accounts launch.</p>
      <button className="e-btn pri wide" style={{ marginTop: 16 }} onClick={onClose}>Done</button>
    </Sheet>
  );
  return (
    <Sheet title="Add evidence" sub="Five short questions. Echo counts people, not likes." onClose={onClose}>
      <div className="e-f" style={{ padding: 0 }}>
        {yn(happens, setHappens, 'Does this happen to you?')}
        {happens && <>
          <div className="e-fl">How often?<div className="e-seg">{FREQ.map(([k, l]) => <button key={k} type="button" className={'e-btn sm' + (freq === k ? ' on' : '')} onClick={() => setFreq(k)}>{l}</button>)}</div></div>
          <label className="e-fl">What do you do today?<input className="e-in" value={alt} maxLength={140} onChange={(e) => { setAlt(e.target.value); setErr(''); }} placeholder="In a few words" /></label>
          {yn(test, setTest, 'Would you test a solution?')}
          {yn(pay, setPay, 'Would you pay for it?')}
        </>}
        {err && <p className="e-err">{err}</p>}
        <button className="e-btn pri wide" disabled={happens === null || (happens && (test === null || pay === null))} onClick={submit}>Add my answers</button>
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
    <Sheet title="Sources and corrections" onClose={onClose}>
      <dl className="e-rows" style={{ padding: 0 }}>
        <div className="e-row"><dt>Origin</dt><dd>{originText(origin, ev)}</dd></div>
        <div className="e-row"><dt>Original source</dt><dd>{p.source ? (safe ? <a href={safe} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ac)' }}>{p.source.name}</a> : p.source.name) : p.origin === 'direct' ? 'The person who reported it' : 'Not linked'}</dd></div>
        <div className="e-row"><dt>Sources attached</dt><dd>{ev.sources}</dd></div>
        <div className="e-row"><dt>Open corrections</dt><dd>{ev.corrections}</dd></div>
        <div className="e-row"><dt>Type</dt><dd>{ORIGIN_LABEL[origin]}</dd></div>
      </dl>
      <label className="e-fl" style={{ marginTop: 14 }}>Something wrong? Tell Echo.
        <textarea className="e-in" value={text} maxLength={300} onChange={(e) => { setText(e.target.value); setSaved(false); }} placeholder="What should be corrected?" />
      </label>
      <button className="e-btn pri wide" style={{ marginTop: 12 }} onClick={save}>{saved ? 'Saved' : 'Send correction'}</button>
      <p className="e-p" style={{ marginTop: 10, fontSize: 13 }}>A person at Echo reviews corrections. Right now it is saved on this device.</p>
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
