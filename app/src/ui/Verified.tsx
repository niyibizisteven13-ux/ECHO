/**
 * The verified badge, like Instagram's: a solid blue scalloped badge with a white check, the same everywhere.
 * Only an Echo admin can verify someone (on the server).
 */
export function Verified({ size = 16, label = 'Verified' }: { size?: number; label?: string }) {
  return (
    <span className="v-badge" role="img" aria-label={label} title={label}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path fill="var(--color-link)" d="M12 1.6l2.5 1.9 3.1-.3 1.2 2.9 2.9 1.2-.3 3.1 1.9 2.5-1.9 2.5.3 3.1-2.9 1.2-1.2 2.9-3.1-.3L12 22.4l-2.5-1.9-3.1.3-1.2-2.9-2.9-1.2.3-3.1L.7 12l1.9-2.5-.3-3.1 2.9-1.2 1.2-2.9 3.1.3z" />
        <path fill="none" stroke="var(--color-on-link)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="m7.6 12.2 3 3 5.8-6" />
      </svg>
    </span>
  );
}
