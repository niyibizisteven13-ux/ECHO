'use client';
import { useId } from 'react';

/**
 * The Oasis logo, Steven's design (Dec 2026): an open square frame, a circle, and two interlocking arches
 * kept inside the circle. Square line ends, sharp corners. Drawn in the current text colour, so it is
 * white on Echo's black screens (the design file uses #18181B on light backgrounds).
 */
const ARCH = 'M65 212L65 92A55 55 0 0 1 175 92L175 212';

/**
 * draw: the logo draws itself in once, with Steven's loader motion (frame, circle, then the arches), each time
 * it appears or `replay` changes. Off for reduced motion. Use OasisLoader instead while Oasis is working.
 */
export function OasisMark({ size = 24, draw = true, replay }: { size?: number; draw?: boolean; replay?: number }) {
  const id = 'oc' + useId().replace(/[^a-zA-Z0-9]/g, '');
  // 11 is the design's line; small marks get a little more so the lines stay visible on a phone.
  const sw = size >= 64 ? 11 : size >= 28 ? 14 : 17;
  return (
    <svg key={replay} className={draw ? 'oasis-mark draw' : 'oasis-mark'} viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" fill="none" style={{ flex: 'none' }}>
      <defs><clipPath id={id}><circle cx="120" cy="120" r="92" /></clipPath></defs>
      <g stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter">
        <path className="om-base" d="M28 120L28 212L212 212L212 120" />
        <circle className="om-circle" cx="120" cy="120" r="92" transform="rotate(-90 120 120)" />
        <g clipPath={`url(#${id})`}>
          <path className="om-arch-l" d={ARCH} transform="translate(-14 0)" />
          <path className="om-arch-r" d={ARCH} transform="translate(14 0)" />
        </g>
      </g>
    </svg>
  );
}
