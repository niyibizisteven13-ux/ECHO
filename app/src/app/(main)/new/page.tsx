'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CATEGORIES, loadMine, saveMine, type Category, type StoredProblem } from '@/lib/problems';
import { emptyEvidence } from '@/evidence/types';
import { hasPhone } from '@/lib/privacy';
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
  const [pitch, setPitch] = useState(false);
  const [ask, setAsk] = useState('');
  const [uses, setUses] = useState('');
  const [needs, setNeeds] = useState<Array<'money' | 'skills' | 'tools' | 'mentor'>>(['money']);
  const [proof, setProof] = useState('');
  const ok = title.trim().length >= 8 && (!pitch || needs.length > 0);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasPhone(`${title} ${body} ${quote} ${area} ${uses} ${proof}`)) { setErr('Please remove phone numbers. Echo never stores them.'); return; }
    const p: StoredProblem = {
      id: 'p' + Date.now().toString(36), at: Date.now(), title: title.trim().slice(0, 160), body: body.trim().slice(0, 600) || undefined,
      quote: quote.trim().slice(0, 240) || undefined, area: area.trim().slice(0, 40) || undefined, category: cat, anon,
      origin: mine || pitch ? 'direct' : 'community', evidence: { ...emptyEvidence(), affected: mine || pitch ? 1 : 0 },
      pitch: pitch ? { ask: Math.min(50000000, Math.max(0, Math.round(+ask.replace(/\D/g, '') || 0))), uses: uses.split('\n').map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 4), needs: needs.length ? needs : ['skills'], proof: proof.trim().slice(0, 120) || undefined } : undefined,
    };
    saveMine([p, ...loadMine()]);
    r.push('/post/' + p.id);
  };
  return (
    <form className="e-f" onSubmit={submit}>
      <div className="e-seg" role="group" aria-label="What are you posting?">
        <button type="button" className={'e-btn sm' + (!pitch ? ' on' : '')} aria-pressed={!pitch} onClick={() => setPitch(false)}>Report a problem</button>
        <button type="button" className={'e-btn sm' + (pitch ? ' on' : '')} aria-pressed={pitch} onClick={() => setPitch(true)}>Pitch an idea</button>
      </div>
      <div><h1 className="e-h1">{pitch ? 'Pitch your idea' : 'Report a problem'}</h1><p className="e-p" style={{ marginTop: 6 }}>{pitch ? 'Have an idea but no money to start? Say what you need. People with money, skills or tools can offer to back you.' : 'Say what happens, to whom, and where. Echo checks it with affected people.'}</p></div>
      <label className="e-fl">{pitch ? 'What is your idea, and what problem does it fix?' : 'What is the problem?'}<input className="e-in" value={title} onChange={(e) => { setTitle(e.target.value); setErr(''); }} maxLength={160} placeholder="Students cannot find affordable printing" /></label>
      {pitch && <>
        <div className="e-fl">What do you need?<div className="e-seg">{([['money', 'Money'], ['skills', 'Skills'], ['tools', 'Tools or space'], ['mentor', 'A mentor']] as const).map(([k, l]) => <button key={k} type="button" className={'e-btn sm' + (needs.includes(k) ? ' on' : '')} aria-pressed={needs.includes(k)} onClick={() => setNeeds(needs.includes(k) ? needs.filter((x) => x !== k) : [...needs, k])}>{l}</button>)}</div></div>
        {needs.includes('money') && <>
          <label className="e-fl">How much do you need to start? (RWF)<input className="e-in" inputMode="numeric" value={ask} onChange={(e) => setAsk(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} placeholder="150000" /></label>
          <label className="e-fl">What exactly is the money for? One item per line.<textarea className="e-in" value={uses} onChange={(e) => { setUses(e.target.value); setErr(''); }} maxLength={240} placeholder={'Second-hand printer\nPaper and ink'} /></label>
        </>}
        <label className="e-fl">What proof do you have already? (optional)<input className="e-in" value={proof} onChange={(e) => { setProof(e.target.value); setErr(''); }} maxLength={120} placeholder="5 students said they would pay" /></label>
        <div className="e-banner ac" role="note"><b>No money yet?</b> Start with Solve: ask 5 people and make a first sale by hand. Pitches with proof get backed faster. Echo does not hold money. Backers and you agree terms yourselves.</div>
      </>}
      <label className="e-fl">Tell the story in your words (optional)<textarea className="e-in" value={quote} onChange={(e) => { setQuote(e.target.value); setErr(''); }} maxLength={240} placeholder="Every week some tomatoes remain unsold and spoil." /></label>
      <label className="e-fl">More detail (optional)<textarea className="e-in" value={body} onChange={(e) => { setBody(e.target.value); setErr(''); }} maxLength={600} /></label>
      <label className="e-fl">Where?<input className="e-in" value={area} onChange={(e) => setArea(e.target.value)} maxLength={40} placeholder="Huye" /></label>
      <div className="e-fl">Topic<div className="e-seg">{CATEGORIES.map((c) => <button key={c.id} type="button" className={'e-btn sm' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}</div></div>
      <div className="e-fl">How do you know about it?<div className="e-seg">
        <button type="button" className={'e-btn sm' + (mine ? ' on' : '')} aria-pressed={mine} onClick={() => setMine(true)}>It happens to me</button>
        <button type="button" className={'e-btn sm' + (!mine ? ' on' : '')} aria-pressed={!mine} onClick={() => setMine(false)}>I saw it happen</button>
      </div></div>
      <div className="e-toggle"><div><b>Protect my identity</b><small>Your name is not shown on the post.</small></div>
        <button type="button" role="switch" aria-checked={anon} aria-label="Protect my identity" className="e-sw" onClick={() => setAnon(!anon)} /></div>
      {!mine && <div className="e-banner">Reports from witnesses are labelled <b>Community report</b> until affected people confirm them.</div>}
      {err && <p className="e-err">{err}</p>}
      <button className="e-btn pri wide" type="submit" disabled={!ok}><Icon name="check" size={18} />{pitch ? 'Post pitch' : 'Post'}</button>
    </form>
  );
}
