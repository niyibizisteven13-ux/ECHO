import { useId } from 'react';

/** The Oasis logo: a circle, a square frame and two interlocking arches. */
export function OasisMark({ size = 24 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  const sw = size >= 48 ? 14 : size >= 28 ? 14 : 17;
  const arch = 'M 65 212 L 65 92 A 55 55 0 0 1 175 92 L 175 212';
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <defs><clipPath id={id}><circle cx="120" cy="120" r="92" /></clipPath></defs>
      <path d="M 28 120 L 28 212 L 212 212 L 212 120" />
      <circle cx="120" cy="120" r="92" />
      <g clipPath={`url(#${id})`}>
        <path d={arch} transform="translate(-14 0)" />
        <path d={arch} transform="translate(14 0)" />
      </g>
    </svg>
  );
}
