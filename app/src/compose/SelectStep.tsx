'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useRef, useState } from 'react';
import { CARD_BG, cardInk, cardVar, shrinkPhoto } from '@/lib/media';
import { NO_EDITS } from '@/lib/photoEdit';
import type { Draft } from '@/lib/draft';
import { Icon } from '@/ui/Icon';

const MAX_PICKS = 12;

/** Step 1, like Instagram's gallery: a big preview on top, photos to pick below, Photo or Text at the bottom. */
export function SelectStep({ d, set, onClose, onNext, canNext }: {
  d: Draft; set: (p: Partial<Draft>) => void; onClose: () => void; onNext: () => void; canNext: boolean;
}) {
  const [picks, setPicks] = useState<string[]>(() => (d.photo ? [d.photo] : []));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const cam = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const choose = (photo: string) => { if (photo !== d.photo) set({ photo, edits: NO_EDITS, mode: 'photo' }); };

  const add = async (files?: FileList | null) => {
    const list = [...(files ?? [])].slice(0, MAX_PICKS);
    if (!list.length) return;
    setBusy(true); setErr('');
    const got: string[] = [];
    for (const f of list) {
      try { got.push(await shrinkPhoto(f)); } catch (e) { setErr((e as Error).message); }
    }
    setBusy(false);
    if (!got.length) return;
    setPicks((p) => [...got, ...p.filter((x) => !got.includes(x))].slice(0, MAX_PICKS));
    choose(got[0]);
  };

  const text = d.mode === 'text';

  return (
    <div className="pe-wrap">
      <header className="pe-top">
        <button type="button" className="pe-ib" aria-label="Close" onClick={onClose}><Icon name="close" size={24} /></button>
        <h1>New post</h1>
        <button type="button" className="pe-next" disabled={!canNext || busy} onClick={onNext}>Next</button>
      </header>

      <div className="pe-stage" style={text ? { background: cardVar(d.bg), color: cardInk(d.bg) } : undefined}>
        {!text && (d.photo
          ? <img className="pe-photo k-photo" src={d.photo} alt="Your photo" />
          : <div className="pe-empty"><Icon name="camera" size={64} /><b>Show the problem</b></div>)}
        {text && (
          <textarea className="k-type" value={d.text} maxLength={200} rows={4} aria-label="Type the problem" autoFocus
            placeholder="Type the problem…" onChange={(e) => set({ text: e.target.value })} />
        )}
      </div>

      <div className="pe-below">
        {err && <p className="k-err" role="alert">{err}</p>}
        {text ? (
          <div className="k-colors pe-colors" role="group" aria-label="Card colour">
            {CARD_BG.map((_, i) => (
              <button key={i} type="button" className="k-color" aria-label={`Colour ${i + 1}`} aria-pressed={d.bg === i} style={{ background: cardVar(i) }} onClick={() => set({ bg: i })} />
            ))}
          </div>
        ) : (
          <>
            <h2 className="pe-h">Recents</h2>
            <ul className="pe-grid">
              <li><button type="button" className="pe-tile pe-act" onClick={() => gallery.current?.click()}><Icon name="image" size={28} />Gallery</button></li>
              <li><button type="button" className="pe-tile pe-act" onClick={() => cam.current?.click()}><Icon name="camera" size={28} />Camera</button></li>
              {picks.map((p, i) => (
                <li key={p.slice(-24) + i}>
                  <button type="button" className="pe-tile" aria-label={`Photo ${i + 1}`} aria-pressed={p === d.photo} onClick={() => choose(p)}>
                    <img src={p} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="k-modes pe-modes" role="group" aria-label="Mode">
        <button type="button" aria-pressed={!text} onClick={() => set({ mode: 'photo' })}>Photo</button>
        <button type="button" aria-pressed={text} onClick={() => set({ mode: 'text' })}>Text</button>
      </div>

      <input ref={cam} className="e-sr" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <input ref={gallery} className="e-sr" type="file" accept="image/*" multiple tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </div>
  );
}
