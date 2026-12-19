/** The Echo mark: a dot and two ripples, a voice that travels. Uses the current text colour. Not the Oasis logo. */
export function EchoMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
      <circle cx="9" cy="16" r="3.2" fill="currentColor" stroke="none" />
      <path d="M15 9.5a9 9 0 0 1 0 13" />
      <path d="M20.5 5a15 15 0 0 1 0 22" opacity=".6" />
    </svg>
  );
}
