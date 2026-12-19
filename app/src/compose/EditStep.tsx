'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useEffect, useRef, useState } from 'react';
import { ASPECTS, cssFilter, drawEdited, FILTERS, loadImage, panBy, type Edits } from '@/lib/photoEdit';
import type { Draft } from '@/lib/draft';
import { Icon } from '@/ui/Icon';

type Tab = 'filter' | 'crop' | 'adjust';
const TABS: Array<{ id: Tab; label: string }> = [{ id: 'filter', label: 'Filter' }, { id: 'crop', label: 'Crop' }, { id: 'adjust', label: 'Adjust' }];

/** Step 2, like Instagram's edit screen: the photo as it will be posted, then Filter, Crop or Adjust. Drag the photo to move the crop. */
export function EditStep({ d, set, onBack, onNext }: { d: Draft; set: (p: Partial<Draft>) => void; onBack: () => void; onNext: () => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [tab, setTab] = useState<Tab>('filter');
  const view = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const e = d.edits;
  const edit = (p: Partial<Edits>) => set({ edits: { ...e, ...p } });

  useEffect(() => {
    let on = true;
    if (d.photo) loadImage(d.photo).then((i) => { if (on) setImg(i); }).catch(() => {});
    return () => { on = false; };
  }, [d.photo]);

  useEffect(() => { if (img && view.current) drawEdited(img, e, view.current, 720); }, [img, e]);

  /** Width the photo is drawn at on screen (the canvas is letterboxed to fit). */
  const shown = (c: HTMLCanvasElement) => Math.min(c.clientWidth, c.clientHeight * (c.width / Math.max(c.height, 1)));
  const size = () => {
    const w = img?.naturalWidth ?? 1, h = img?.naturalHeight ?? 1;
    return e.rot % 2 ? [h, w] : [w, h];
  };
  const down = (ev: React.PointerEvent) => { drag.current = { x: ev.clientX, y: ev.clientY }; (ev.target as Element).setPointerCapture?.(ev.pointerId); };
  const move = (ev: React.PointerEvent) => {
    if (!drag.current || !view.current) return;
    const [w, h] = size();
    edit(panBy(e, w, h, ev.clientX - drag.current.x, ev.clientY - drag.current.y, shown(view.current)));
    drag.current = { x: ev.clientX, y: ev.clientY };
  };
  const up = () => { drag.current = null; };
  const nudge = (ev: React.KeyboardEvent) => {
    const k: Record<string, [number, number]> = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] };
    if (!k[ev.key] || !view.current) return;
    ev.preventDefault();
    const [w, h] = size();
    edit(panBy(e, w, h, k[ev.key][0], k[ev.key][1], shown(view.current)));
  };

  return (
    <div className="pe-wrap">
      <header className="pe-top">
        <button type="button" className="pe-ib" aria-label="Back" onClick={onBack}><Icon name="back" size={24} /></button>
        <h1>Edit</h1>
        <button type="button" className="pe-next" disabled={!img} onClick={onNext}>Next</button>
      </header>

      <div className="pe-stage pe-edit">
        <canvas ref={view} className="pe-canvas" role="img" aria-label="Your photo. Drag or use arrow keys to move it." tabIndex={0}
          style={{ filter: cssFilter(e) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={nudge} />
      </div>

      <div className="pe-below">
        {tab === 'filter' && (
          <ul className="pe-filters" aria-label="Filters">
            {FILTERS.map((f) => (
              <li key={f.id}>
                <button type="button" className="pe-filter" aria-pressed={e.filter === f.id} onClick={() => edit({ filter: f.id })}>
                  {d.photo && <img src={d.photo} alt="" style={{ filter: cssFilter({ filter: f.id, light: 0, contrast: 0 }) }} />}
                  <span>{f.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {tab === 'crop' && (
          <div className="pe-tools">
            <div className="pe-chips" role="group" aria-label="Shape">
              {ASPECTS.map((a) => <button key={a.id} type="button" className="pe-chip" aria-pressed={e.aspect === a.id} onClick={() => edit({ aspect: a.id, x: 0, y: 0 })}>{a.label}</button>)}
              <button type="button" className="pe-chip" onClick={() => edit({ rot: ((e.rot + 1) % 4) as Edits['rot'], x: 0, y: 0 })}><Icon name="repeat" size={18} />Turn</button>
            </div>
            <label className="pe-slider">Zoom
              <input type="range" min={100} max={300} step={5} value={Math.round(e.zoom * 100)} onChange={(ev) => edit({ zoom: +ev.target.value / 100 })} />
            </label>
          </div>
        )}
        {tab === 'adjust' && (
          <div className="pe-tools">
            <label className="pe-slider">Light
              <input type="range" min={-50} max={50} value={e.light} onChange={(ev) => edit({ light: +ev.target.value })} />
            </label>
            <label className="pe-slider">Contrast
              <input type="range" min={-50} max={50} value={e.contrast} onChange={(ev) => edit({ contrast: +ev.target.value })} />
            </label>
          </div>
        )}
      </div>

      <div className="k-modes pe-modes" role="group" aria-label="Tools">
        {TABS.map((t) => <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
    </div>
  );
}
