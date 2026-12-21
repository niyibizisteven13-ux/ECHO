'use client';
import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { useSwipeClose } from './useSwipeClose';

/** Bottom sheet on phones, centred dialog on desktop. Esc, outside tap and a pull down (phones) close it. */
export function Sheet({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwipeClose(ref, onClose);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    ref.current?.querySelector<HTMLElement>('input,textarea,button.e-opt,button')?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [onClose]);
  return (
    <div className="e-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="e-sh" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="e-grab" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div><h2>{title}</h2>{sub && <p className="e-p">{sub}</p>}</div>
          <button className="e-ibtn" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>
        <div style={{ marginTop: 14 }}>{children}</div>
      </div>
    </div>
  );
}
