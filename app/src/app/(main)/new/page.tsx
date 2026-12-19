'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { creditName, creditOrigin } from '@/accounts/types';
import { postEvents, record } from '@/automation/outbox';
import { CARD_BG, cardInk, cardVar, savePhoto, shrinkPhoto, type Media } from '@/lib/media';
import { CATEGORIES, loadMine, saveMine } from '@/lib/problems';
import { CAT_EMOJI, guessCategory, makeReport } from '@/lib/report';
import { useAccount } from '@/ui/hooks';
import { loadContact } from '@/lib/contact';
import { OFFER_LABEL, PITCH_WARNING, type OfferKind } from '@/lib/offers';
import { hasPhone } from '@/lib/privacy';
import { ContactStep } from '@/ui/ContactStep';
import { Icon } from '@/ui/Icon';
import { Glyph } from '@/ui/Glyph';

type Mode = 'photo' | 'text';

/**
 * Posting, like TikTok: a full-screen capture first (take a photo, pick one, or type on a colour card),
 * then one caption screen. Oasis picks the topic, checks the words and plans the messages.
 */
export default function NewPost() {
  const r = useRouter();
  const [step, setStep] = useState<'capture' | 'caption' | 'reach'>('capture');
  const [posted, setPosted] = useState('');
  const [mode, setMode] = useState<Mode>('photo');
  const [photo, setPhoto] = useState<string | null>(null);
  const [bg, setBg] = useState(0);
  const [text, setText] = useState('');
  const [area, setArea] = useState('');
  const [saw, setSaw] = useState(false);
  const [err, setErr] = useState('');
  const account = useAccount();
  const canCredit = !!account?.org;
  const [credit, setCredit] = useState(false);
  const [link, setLink] = useState('');
  const [pitch, setPitch] = useState(false);
  const [ask, setAsk] = useState('');
  const [uses, setUses] = useState('');
  const [needs, setNeeds] = useState<OfferKind[]>(['money']);
  const [proof, setProof] = useState('');
  const cam = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const pick = async (f?: File | null) => {
    if (!f) return;
    try { setPhoto(await shrinkPhoto(f)); setErr(''); } catch (e) { setErr((e as Error).message); }
  };
  const ready = mode === 'photo' ? !!photo : text.trim().length >= 8;
  const cat = guessCategory(text);
  const topic = CATEGORIES.find((c) => c.id === cat)?.label ?? 'Other';

  const post = (e: React.FormEvent) => {
    e.preventDefault();
    const res = makeReport({ text, area, saw });
    if (!res.ok) { setErr(res.message); return; }
    const url = link.trim();
    if (credit && url && !/^https:\/\/[^\s]+$/.test(url)) { setErr('Link must start with https://'); return; }
    if (pitch && hasPhone(`${uses} ${proof}`)) { setErr('Please remove phone numbers. Echo never stores them.'); return; }
    const pitched = pitch ? {
      ask: needs.includes('money') ? Math.min(50000000, Math.max(0, Math.round(+ask.replace(/\D/g, '') || 0))) : 0,
      uses: needs.includes('money') ? uses.split('\n').map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 4) : [],
      needs: needs.length ? needs : (['skills'] as OfferKind[]),
      proof: proof.trim().slice(0, 120) || undefined,
    } : undefined;
    let media: Media | undefined = mode === 'text' ? { kind: 'text', bg } : undefined;
    if (mode === 'photo' && photo) media = savePhoto(res.post.id, photo) ? { kind: 'photo' } : undefined;
    const p = credit && account
      ? { ...res.post, media, pitch: pitched, anon: false, origin: creditOrigin(account), source: { name: creditName(account), url: url || undefined } }
      : { ...res.post, media, pitch: pitched };
    saveMine([p, ...loadMine()]);
    record(postEvents(p.id, p, p.at), p.title, p.at);
    // Once: where Echo's bot sends replies and updates about this post.
    if (loadContact()) r.push('/post/' + p.id); else { setPosted(p.id); setStep('reach'); }
  };

  if (step === 'reach') return <ContactStep onDone={() => r.push('/post/' + posted)} />;

  if (step === 'caption') return (
    <form className="c-wrap" onSubmit={post}>
      <header className="c-top">
        <button type="button" className="c-ib" aria-label="Back" onClick={() => setStep('capture')}><Icon name="back" size={22} /></button>
        <h1>New post</h1>
        <span />
      </header>
      <div className="c-row">
        <div className="c-thumb" aria-hidden="true" style={mode === 'text' ? { background: cardVar(bg), color: cardInk(bg) } : undefined}>
          {mode === 'photo' && photo ? <img src={photo} alt="" /> : <span>{text}</span>}
        </div>
        <textarea className="c-text" value={text} maxLength={400} rows={5} autoFocus aria-label="What is the problem?"
          placeholder="What is the problem? One sentence." onChange={(e) => { setText(e.target.value); setErr(''); }} />
      </div>
      <ul className="c-list">
        <li><label className="c-opt"><span aria-hidden="true"><Glyph e="📍" /></span><input value={area} maxLength={40} aria-label="Where" placeholder="Where?" onChange={(e) => setArea(e.target.value)} /></label></li>
        <li><button type="button" className={'c-opt' + (saw ? ' on' : '')} aria-pressed={saw} onClick={() => setSaw(!saw)}><span aria-hidden="true"><Glyph e="👀" /></span>I saw it, not mine</button></li>
        {canCredit && account && (
          <li><button type="button" className={'c-opt' + (credit ? ' on' : '')} aria-pressed={credit} onClick={() => setCredit(!credit)}>
            <span aria-hidden="true"><Icon name="building" size={22} /></span>As {creditName(account)}</button></li>
        )}
        {credit && (
          <li><label className="c-opt"><span aria-hidden="true"><Glyph e="🔗" /></span><input value={link} maxLength={300} inputMode="url" aria-label="Source link" placeholder="Source link (https://…)" onChange={(e) => { setLink(e.target.value); setErr(''); }} /></label></li>
        )}
        <li><button type="button" className={'c-opt' + (pitch ? ' on' : '')} aria-pressed={pitch} onClick={() => setPitch(!pitch)}><span aria-hidden="true"><Glyph e="💡" /></span>Pitch an idea: I need backing</button></li>
        {pitch && <>
          <li><div className="c-opt" role="group" aria-label="What do you need?" style={{ flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(OFFER_LABEL) as OfferKind[]).map((k) => <button key={k} type="button" className={'e-btn sm' + (needs.includes(k) ? ' on' : '')} aria-pressed={needs.includes(k)} onClick={() => setNeeds(needs.includes(k) ? needs.filter((x) => x !== k) : [...needs, k])}>{OFFER_LABEL[k]}</button>)}
          </div></li>
          {needs.includes('money') && <>
            <li><label className="c-opt"><span aria-hidden="true"><Glyph e="💵" /></span><input value={ask} inputMode="numeric" aria-label="How much to start, in RWF" placeholder="How much to start? (RWF)" onChange={(e) => setAsk(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} /></label></li>
            <li><label className="c-opt"><span aria-hidden="true"><Glyph e="🧾" /></span><textarea value={uses} maxLength={240} rows={2} aria-label="What the money is for, one per line" placeholder="What is it for? One per line" onChange={(e) => { setUses(e.target.value); setErr(''); }} /></label></li>
          </>}
          <li><label className="c-opt"><span aria-hidden="true"><Glyph e="✅" /></span><input value={proof} maxLength={120} aria-label="Proof so far (optional)" placeholder="Proof so far (optional)" onChange={(e) => { setProof(e.target.value); setErr(''); }} /></label></li>
        </>}
        <li><span className="c-opt ro"><span aria-hidden="true"><Glyph e={text.trim().length > 3 ? CAT_EMOJI[cat] : '🏷️'} /></span>Topic: {text.trim().length > 3 ? topic : '…'}<small>by Oasis</small></span></li>
      </ul>
      {err && <p className="c-err" role="alert">{err}</p>}
      <p className="c-note"><Icon name="shield" size={16} />{credit ? 'Your organization is shown.' : 'Name hidden.'} No faces or phone numbers. Photo location removed.</p>
      {pitch && <p className="c-note" role="note">{PITCH_WARNING}</p>}
      <button className="c-post" type="submit" disabled={text.trim().length < 8 || (pitch && needs.length === 0)}><Icon name="send" size={20} />{pitch ? 'Post pitch' : 'Post'}</button>
    </form>
  );

  return (
    <div className="k-wrap">
      <h1 className="e-sr">Post a problem</h1>
      <div className="k-view" style={mode === 'text' ? { background: cardVar(bg), color: cardInk(bg) } : undefined}>
        {mode === 'photo' && (photo
          ? <img className="k-photo" src={photo} alt="Your photo" />
          : <div className="k-empty"><span aria-hidden="true"><Glyph e="📷" /></span><b>Show the problem</b></div>)}
        {mode === 'text' && (
          <textarea className="k-type" value={text} maxLength={200} rows={4} aria-label="Type the problem"
            placeholder="Type the problem…" onChange={(e) => { setText(e.target.value); setErr(''); }} />
        )}
      </div>

      <header className="k-top">
        <Link href="/" className="k-ib" aria-label="Close"><Icon name="close" size={22} /></Link>
        <button type="button" className="k-next" disabled={!ready} onClick={() => setStep('caption')}>Next</button>
      </header>

      <div className="k-bottom">
        {err && <p className="k-err" role="alert">{err}</p>}
        {mode === 'photo' ? (
          <div className="k-ctrls">
            <button type="button" className="k-side" onClick={() => gallery.current?.click()}><span aria-hidden="true"><Glyph e="🖼️" /></span>Gallery</button>
            <button type="button" className="k-shutter" aria-label={photo ? 'Retake photo' : 'Take photo'} onClick={() => cam.current?.click()}><span /></button>
            {photo
              ? <button type="button" className="k-side" onClick={() => setPhoto(null)}><span aria-hidden="true"><Glyph e="↺" /></span>Clear</button>
              : <span className="k-side ghost" />}
          </div>
        ) : (
          <div className="k-colors" role="group" aria-label="Card colour">
            {CARD_BG.map((_, i) => (
              <button key={i} type="button" className="k-color" aria-label={`Colour ${i + 1}`} aria-pressed={bg === i} style={{ background: cardVar(i) }} onClick={() => setBg(i)} />
            ))}
          </div>
        )}
        <div className="k-modes" role="group" aria-label="Mode">
          <button type="button" aria-pressed={mode === 'photo'} onClick={() => setMode('photo')}>Photo</button>
          <button type="button" aria-pressed={mode === 'text'} onClick={() => setMode('text')}>Text</button>
        </div>
      </div>

      <input ref={cam} className="e-sr" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files?.[0])} />
      <input ref={gallery} className="e-sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
