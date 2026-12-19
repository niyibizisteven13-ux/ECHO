'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CATEGORIES, loadMine, saveMine, type Category, type StoredProblem } from '@/lib/problems';
import { emptyEvidence } from '@/evidence/types';
import { hasPhone } from '@/lib/privacy';
import { triage } from '@/brain/triage';
import { Icon } from '@/ui/Icon';

export default function NewPost() {
  const r = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [quote, setQuote] = useState('');
  const [area, setArea] = useState('');
  const [cat, setCat] = useState<Category>('other');
  const [mine, setMine] = useState(true);
  const [anon, setAnon] = useState(true);
  const [err, setErr] = useState('');
  const ok = title.trim().length >= 8;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasPhone(`${title} ${body} ${quote} ${area}`)) { setErr('Please remove phone numbers. Echo never stores them.'); return; }
    const t = triage({ title, body: `${quote} ${body}`, area });
    if (!t.ok) { setErr(t.message); return; }
    const p: StoredProblem = {
      id: 'p' + Date.now().toString(36), at: Date.now(), title: title.trim().slice(0, 160), body: body.trim().slice(0, 600) || undefined,
      quote: quote.trim().slice(0, 240) || undefined, area: area.trim().slice(0, 40) || undefined, category: cat, anon,
      origin: mine ? 'direct' : 'community', evidence: { ...emptyEvidence(), affected: mine ? 1 : 0 },
    };
    saveMine([p, ...loadMine()]);
    r.push('/post/' + p.id);
  };
  return (
    <form className="e-f" onSubmit={submit}>
      <div><h1 className="e-h1">Report a problem</h1><p className="e-p" style={{ marginTop: 6 }}>What, who, where.</p></div>
      <label className="e-fl"><span className="e-lab"><Icon name="flag" size={16} />Problem</span><input className="e-in" value={title} onChange={(e) => { setTitle(e.target.value); setErr(''); }} maxLength={160} placeholder="Students cannot find affordable printing" /></label>
      <label className="e-fl"><span className="e-lab"><Icon name="chat" size={16} />In your words (optional)</span><textarea className="e-in" value={quote} onChange={(e) => { setQuote(e.target.value); setErr(''); }} maxLength={240} placeholder="Every week some tomatoes remain unsold and spoil." /></label>
      <label className="e-fl"><span className="e-lab"><Icon name="evidence" size={16} />Details (optional)</span><textarea className="e-in" value={body} onChange={(e) => { setBody(e.target.value); setErr(''); }} maxLength={600} /></label>
      <label className="e-fl"><span className="e-lab"><Icon name="pin" size={16} />Where</span><input className="e-in" value={area} onChange={(e) => setArea(e.target.value)} maxLength={40} placeholder="Huye" /></label>
      <div className="e-fl" role="group" aria-label="Topic"><span className="e-lab"><Icon name="compass" size={16} />Topic</span><div className="e-seg">{CATEGORIES.map((c) => <button key={c.id} type="button" className={'e-btn sm' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}</div></div>
      <div className="e-fl" role="group" aria-label="How do you know"><span className="e-lab"><Icon name="user" size={16} />How do you know</span><div className="e-seg">
        <button type="button" className={'e-btn sm' + (mine ? ' on' : '')} aria-pressed={mine} onClick={() => setMine(true)}>Me</button>
        <button type="button" className={'e-btn sm' + (!mine ? ' on' : '')} aria-pressed={!mine} onClick={() => setMine(false)}>I saw it</button>
      </div></div>
      <div className="e-toggle"><div><b style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="shield" size={18} />Hide my name</b></div>
        <button type="button" role="switch" aria-checked={anon} aria-label="Hide my name" className="e-sw" onClick={() => setAnon(!anon)} /></div>
      {!mine && <div className="e-banner">Marked <b>Unconfirmed</b> until people who have it say so.</div>}
      {err && <p className="e-err">{err}</p>}
      <button className="e-btn pri wide" type="submit" disabled={!ok}><Icon name="check" size={18} />Post</button>
    </form>
  );
}
