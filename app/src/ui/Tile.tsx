import Link from 'next/link';
import { businessPotential, problemConfidence } from '@/evidence/score';
import { evidenceFor, loadMe, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { PostVisual } from './PostVisual';

/** A report as a small square, like a video thumbnail. Tap opens it full screen. */
export function Tile({ p }: { p: StoredProblem }) {
  const e = evidenceFor(p, loadMe(p.id));
  const proven = problemConfidence(e, p.origin ?? 'community') >= 50 && businessPotential(e) >= 30;
  return (
    <Link href={'/post/' + p.id} className="g-tile">
      <span className="g-bg" aria-hidden="true"><PostVisual id={p.id} category={p.category} /></span>
      <span className="g-emoji" aria-hidden="true">{CAT_EMOJI[(p.category as Category) ?? 'other'] ?? '📌'}</span>
      {proven && <span className="g-badge">✅</span>}
      <b className="g-title">{p.title}</b>
      <span className="g-count" aria-label={`${e.affected} have it`}>🙋 {e.affected}</span>
    </Link>
  );
}
