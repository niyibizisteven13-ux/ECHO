'use client';
/**
 * The Oasis logo, Steven's design (Dec 2026): an open square frame and two interlocking arches
 * standing on it. Steven asked to drop the circle (Dec 20). Square line ends, sharp corners. Drawn in the current text colour, so it is
 * white on Echo's black screens (the design file uses #18181B on light backgrounds).
 */
const ARCH = 'M65 212L65 92A55 55 0 0 1 175 92L175 212';

export function OasisMark({ size = 24 }: { size?: number }) {
  // 11 is the design's line; small marks get a little more so the lines stay visible on a phone.
  const sw = size >= 64 ? 11 : size >= 28 ? 14 : 17;
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" fill="none" style={{ flex: 'none' }}>
      <g stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter">
        <path d="M28 120L28 212L212 212L212 120" />
        <path d={ARCH} transform="translate(-14 0)" />
        <path d={ARCH} transform="translate(14 0)" />
      </g>
    </svg>
  );
}
