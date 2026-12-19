/** The blue tick: a scalloped seal with a check. Shown only for people, organizations and problems Echo has verified. */
export function Tick({ size = 18, label = 'Verified' }: { size?: number; label?: string }) {
  const bumps = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [12 + Math.cos(a) * 7.6, 12 + Math.sin(a) * 7.6] as const; });
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={label} style={{ flex: 'none', verticalAlign: '-0.2em' }}>
      <title>{label}</title>
      <g fill="#1d9bf0">
        <circle cx="12" cy="12" r="8" />
        {bumps.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.1" />)}
      </g>
      <path d="m7.9 12.3 2.8 2.8 5.5-5.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
