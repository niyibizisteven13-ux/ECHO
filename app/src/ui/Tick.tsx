import { Verified } from './Verified';

/** The blue tick: the same verified badge as everywhere else (see Verified.tsx). */
export function Tick({ size = 18, label = 'Verified' }: { size?: number; label?: string }) {
  return <Verified size={size} label={label} />;
}
