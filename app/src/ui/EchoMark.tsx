/**
 * The Echo logo, from 🤔: the thinking curve becomes a question mark of seven colour bands, and the
 * Echo dot sits under it. Every problem on Echo starts with a question.
 * The seven colours live only in logos (tokens.css --brand-1..7); the app itself stays black and white.
 * `mono` draws it in the current text colour, for places that must stay one colour.
 */
const BANDS = Array.from({ length: 7 }, (_, i) => {
  const r = 31 - i * 4.4;          // red outside, violet inside
  const sx = 64 + (3 - i) * 4.4;   // where the band meets the stem
  return `M${64 - r} 46A${r} ${r} 0 0 1 ${64 + r} 46C${64 + r} 64 ${sx} 62 ${sx} 82`;
});

export function EchoMark({ size = 28, mono = false }: { size?: number; mono?: boolean }) {
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} aria-hidden="true" fill="none" strokeLinecap="round" style={{ flex: 'none' }}>
      {BANDS.map((d, i) => <path key={i} d={d} stroke={mono ? 'currentColor' : `var(--brand-${i + 1})`} strokeWidth={mono ? 4.8 : 4.9} opacity={mono ? 1 - i * 0.08 : 1} />)}
      <circle cx="64" cy="104" r="9.5" fill="currentColor" />
    </svg>
  );
}
