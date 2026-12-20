'use client';
import { useEffect, useId, useState } from 'react';

/**
 * OasisLoader: the Oasis mark drafting itself (frame, then circle, then the two arches), Steven's exact
 * animation (Dec 20), with a calm status line that fades to the next phrase every 2.5 seconds.
 * size: 32 inline in chat, 64 for a full-canvas load. statusText: one fixed line instead of cycling.
 * Screen readers hear one steady "Oasis is thinking", not every phrase.
 */
export const OASIS_STATUS = ['Thinking...', 'Exploring visual directions...', 'Balancing optical kerning...', 'Refining vector geometry...', 'Auditing sector typography...'];
const ARCH = 'M 65 212 L 65 92 A 55 55 0 0 1 175 92 L 175 212';

export function OasisLoader({ size = 32, statusText, showCyclingStatus = true }: { size?: number; statusText?: string; showCyclingStatus?: boolean }) {
  const clip = 'oasis-clip-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [i, setI] = useState(0);
  const cycling = showCyclingStatus && !statusText;
  useEffect(() => {
    if (!cycling) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % OASIS_STATUS.length), 2500);
    return () => window.clearInterval(t);
  }, [cycling]);
  const line = statusText ?? (cycling ? OASIS_STATUS[i] : null);
  return (
    <span className={'oasis-loader' + (size >= 64 ? ' big' : '')} role="status">
      <span className="e-sr">{statusText ?? 'Oasis is thinking'}</span>
      <svg viewBox="0 0 240 240" width={size} height={size} fill="none" aria-hidden="true">
        <defs><clipPath id={clip}><circle cx="120" cy="120" r="92" /></clipPath></defs>
        <g stroke="currentColor" strokeWidth="11" strokeLinecap="square" strokeLinejoin="miter">
          <path className="oasis-base" d="M 28 120 L 28 212 L 212 212 L 212 120" />
          <circle className="oasis-circle" cx="120" cy="120" r="92" transform="rotate(-90 120 120)" />
          <g clipPath={`url(#${clip})`}>
            <path className="oasis-arch-left" d={ARCH} transform="translate(-14, 0)" />
            <path className="oasis-arch-right" d={ARCH} transform="translate(14, 0)" />
          </g>
        </g>
      </svg>
      {line && <span className="oasis-status" key={line} aria-hidden="true">{line}</span>}
    </span>
  );
}
