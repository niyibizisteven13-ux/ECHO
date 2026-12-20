'use client';
import { useEffect, useRef, useState } from 'react';
import { loadMe, ratingFor, saveMe, type StoredProblem } from '@/lib/problems';
import { Icon } from './Icon';

/**
 * Five stars, small, next to Me too: how much this problem matters. Shows the average; one tap opens
 * five stars to rate (tap your star again to take it back). Kept on this phone until accounts exist.
 */
export function Rating({ p, mine }: { p: StoredProblem; mine: { rating?: number } }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const r = ratingFor(p, mine);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', out);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', out); window.removeEventListener('keydown', esc); };
  }, [open]);
  const rate = (n: number) => {
    const m = loadMe(p.id);
    saveMe(p.id, { ...m, rating: m.rating === n ? undefined : n });
    setOpen(false);
  };
  const label = r.n ? `Rating ${r.avg} of 5 from ${r.n}${mine.rating ? `, yours ${mine.rating}` : ''}. Rate` : 'Rate';
  return (
    <div className="f-rate" ref={box}>
      <button type="button" className={'f-act' + (mine.rating ? ' on' : '')} aria-label={label} aria-expanded={open} onClick={() => setOpen((x) => !x)}>
        <Icon name="star" size={24} fill={!!mine.rating} />{r.n > 0 && <b>{r.avg.toFixed(1)}</b>}
      </button>
      {open && (
        <div className="f-stars" role="group" aria-label="How much does it matter?">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={mine.rating === n} onClick={() => rate(n)}>
              <Icon name="star" size={26} fill={!!mine.rating && n <= mine.rating} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
