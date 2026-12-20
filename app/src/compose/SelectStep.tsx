'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useRef, useState } from 'react';
import { CARD_BG, cardInk, cardVar, MAX_PHOTOS, shrinkPhoto } from '@/lib/media';
import { LinkStage, ArticleStage } from './LinkArticle';
import { NO_EDITS } from '@/lib/photoEdit';
import type { Draft } from '@/lib/draft';
import { Icon } from '@/ui/Icon';

const MAX_PICKS = 12;

/** Step 1, like Instagram's gallery: a big preview on top, photos to pick below (one or several), and Photo, Text, Link or Article at the bottom. */
export function SelectStep({ d, set, onClose, onNext, canNext }: {
  d: Draft; set: (p: Partial<Draft>) => void; onClose: () => void; onNext: () => void; canNext: boolean;
}) {
  const [picks, setPicks] = useState<string[]>(() => (d.photo ? [d.photo] : []));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const cam = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const sel = d.photos?.length ? d.photos : d.photo ? [d.photo] : [];
  const choose = (photo: string) => { if (photo !== d.photo) set({ photo, photos: [photo], edits: NO_EDITS, mode: 'photo' }); };
  /** Select several, like Instagram: tap adds or removes, the number shows the order. The first is the cover. */
  const toggle = (photo: string) => {
    const has = sel.includes(photo);
    const next = has ? sel.filter((x) => x !== photo) : [...sel, photo].slice(0, MAX_PHOTOS);
    set({ photos: next, photo: next[0] ?? null, mode: 'photo', ...(next[0] !== d.photo ? { edits: NO_EDITS } : {}) });
  };
  const [multi, setMulti] = useState(() => (d.photos?.length ?? 0) > 1);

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
    // Several picked at once: they become a collection in that order.
    if (got.length > 1 || multi) { const next = [...(multi ? sel : []), ...got].slice(0, MAX_PHOTOS); setMulti(true); set({ photos: next, photo: next[0], mode: 'photo', edits: NO_EDITS }); }
    else choose(got[0]);
  };

  const text = d.mode === 'text';
  const other = d.mode === 'link' || d.mode === 'article';

  return (
    <div className="pe-wrap">
      <header className="pe-top">
        <button type="button" className="pe-ib" aria-label="Close" onClick={onClose}><Icon name="close" size={24} /></button>
        <h1>New post</h1>
        <button type="button" className="pe-next" disabled={!canNext || busy} onClick={onNext}>Next</button>
      </header>

      {d.mode === 'link' && <LinkStage d={d} set={set} />}
      {d.mode === 'article' && <ArticleStage d={d} set={set} />}
      {!other && <div className="pe-stage" style={text ? { background: cardVar(d.bg), color: cardInk(d.bg) } : undefined}>
        {!text && (d.photo
          ? <img className="pe-photo k-photo" src={d.photo} alt="Your photo" />
          : <div className="pe-empty"><Icon name="camera" size={64} /><b>Show the problem</b></div>)}
        {text && (
          <textarea className="k-type" value={d.text} maxLength={200} rows={4} aria-label="Type the problem" autoFocus
            placeholder="Type the problem…" onChange={(e) => set({ text: e.target.value })} />
        )}
        {!text && sel.length > 1 && <span className="pe-count" aria-label={`${sel.length} photos`}><Icon name="grid" size={16} />{sel.length}</span>}
      </div>}

      {!other && <div className="pe-below">
        {err && <p className="k-err" role="alert">{err}</p>}
        {text ? (
          <div className="k-colors pe-colors" role="group" aria-label="Card colour">
            {CARD_BG.map((_, i) => (
              <button key={i} type="button" className="k-color" aria-label={`Colour ${i + 1}`} aria-pressed={d.bg === i} style={{ background: cardVar(i) }} onClick={() => set({ bg: i })} />
            ))}
          </div>
        ) : (
          <>
            <div className="pe-hrow">
              <h2 className="pe-h">Recents</h2>
              <button type="button" className={'pe-multi' + (multi ? ' on' : '')} aria-pressed={multi} onClick={() => { if (multi && sel.length > 1) set({ photos: [sel[0]] }); setMulti(!multi); }}>
                <Icon name="grid" size={18} />Select multiple
              </button>
            </div>
            <ul className="pe-grid">
              <li><button type="button" className="pe-tile pe-act" onClick={() => gallery.current?.click()}><Icon name="image" size={28} />Gallery</button></li>
              <li><button type="button" className="pe-tile pe-act" onClick={() => cam.current?.click()}><Icon name="camera" size={28} />Camera</button></li>
              {picks.map((p, i) => (
                <li key={p.slice(-24) + i}>
                  <button type="button" className="pe-tile" aria-label={`Photo ${i + 1}`} aria-pressed={multi ? sel.includes(p) : p === d.photo} onClick={() => (multi ? toggle(p) : choose(p))}>
                    <img src={p} alt="" />
                    {multi && <span className={'pe-num' + (sel.includes(p) ? ' on' : '')} aria-hidden="true">{sel.includes(p) ? sel.indexOf(p) + 1 : ''}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>}

      <div className="k-modes pe-modes" role="group" aria-label="Mode">
        <button type="button" aria-pressed={d.mode === 'photo'} onClick={() => set({ mode: 'photo' })}>Photo</button>
        <button type="button" aria-pressed={text} onClick={() => set({ mode: 'text' })}>Text</button>
        <button type="button" aria-pressed={d.mode === 'link'} onClick={() => set({ mode: 'link' })}>Link</button>
        <button type="button" aria-pressed={d.mode === 'article'} onClick={() => set({ mode: 'article' })}>Article</button>
      </div>

      <input ref={cam} className="e-sr" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <input ref={gallery} className="e-sr" type="file" accept="image/*" multiple tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </div>
  );
}
