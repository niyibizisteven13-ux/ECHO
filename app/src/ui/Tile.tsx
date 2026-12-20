'use client';
import Link from 'next/link';
import { useLocal } from '@/lib/bus';
import { businessPotential, problemConfidence } from '@/evidence/score';
import { evidenceFor, loadMe, type StoredProblem } from '@/lib/problems';
import { Media } from './Media';
import { Em, Glyph } from '@/ui/Glyph';

/** A post as a small square in a grid. Tap opens it. */
export function Tile({ p }: { p: StoredProblem }) {
  // Read this phone's Me too after load, so the server and the browser draw the same count first.
  const mine = useLocal(() => loadMe(p.id), { experienced: false, answers: null, saved: false }, [p.id]);
  const e = evidenceFor(p, mine);
  // A text card already shows the words; no second title on top of it.
  const text = p.media?.kind === 'text' || p.media?.kind === 'article' || p.media?.kind === 'doc';
  const proven = problemConfidence(e, p.origin ?? 'community') >= 50 && businessPotential(e) >= 30;
  return (
    <Link href={'/post/' + p.id} className={'g-tile' + (text ? ' text' : '')}>
      <span className="g-bg" aria-hidden="true"><Media p={p} /></span>
      {proven && <span className="g-badge"><Em>{"✅"}</Em></span>}
      {!text && <b className="g-title">{p.title}</b>}
      <span className="g-count" aria-label={`${e.affected} have it`}><Glyph e="🙋" size={14} /> {e.affected}</span>
    </Link>
  );
}
