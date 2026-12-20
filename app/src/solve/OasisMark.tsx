/**
 * The Oasis logo: two interlocking arches (two people working on one problem) standing in an open frame.
 * No circle: it stands on its own at any size. One colour (the current text colour).
 */
export function OasisMark({ size = 24 }: { size?: number }) {
  const sw = size >= 28 ? 15 : 18;
  const arch = 'M 0 196 L 0 104 A 40 40 0 0 1 80 104 L 80 196';
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d="M 26 128 L 26 212 L 214 212 L 214 128" />
      <path d={arch} transform="translate(54 0)" />
      <path d={arch} transform="translate(106 0)" />
    </svg>
  );
}
