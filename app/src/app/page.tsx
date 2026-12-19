'use client';
import { useState } from 'react';
import { businessPotential, problemConfidence } from '@/evidence/score';
import { evidenceFor, loadMe } from '@/lib/problems';
import { Reel } from '@/ui/Reel';
import { useProblems } from '@/ui/hooks';

/** Home: full-screen reports, one per swipe. "Proven" puts the strongest evidence first. */
export default function Home() {
  const posts = useProblems();
  const [tab, setTab] = useState<'new' | 'proven'>('new');
  const shown = tab === 'new' ? posts : [...posts].sort((a, b) => {
    const s = (p: typeof a) => { const e = evidenceFor(p, loadMe(p.id)); return problemConfidence(e, p.origin ?? 'community') + businessPotential(e); };
    return s(b) - s(a);
  });
  return (
    <>
      <h1 className="e-sr">Echo</h1>
      <Reel key={tab} posts={shown} top={
        <div className="r-tabs" role="group" aria-label="Feed">
          <button type="button" aria-pressed={tab === 'new'} onClick={() => setTab('new')}>For you</button>
          <button type="button" aria-pressed={tab === 'proven'} onClick={() => setTab('proven')}>Proven</button>
        </div>
      } />
    </>
  );
}
