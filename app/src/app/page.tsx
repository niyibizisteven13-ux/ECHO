'use client';
import { useState } from 'react';
import { businessPotential, problemConfidence } from '@/evidence/score';
import { evidenceFor, loadMe } from '@/lib/problems';
import { EchoMark } from '@/ui/EchoMark';
import { Feed, Stories } from '@/ui/Feed';
import { useProblems } from '@/ui/hooks';

/** Home, like Instagram: my projects as stories, then a feed of problem posts. "Proven" puts the strongest evidence first. */
export default function Home() {
  const posts = useProblems();
  const [tab, setTab] = useState<'new' | 'proven'>('new');
  const shown = tab === 'new' ? posts : [...posts].sort((a, b) => {
    const s = (p: typeof a) => { const e = evidenceFor(p, loadMe(p.id)); return problemConfidence(e, p.origin ?? 'community') + businessPotential(e); };
    return s(b) - s(a);
  });
  return (
    <div className="f-page">
      <header className="f-top">
        <h1 className="f-brand"><EchoMark size={28} />Echo</h1>
        <div className="f-tabs" role="group" aria-label="Feed">
          <button type="button" aria-pressed={tab === 'new'} onClick={() => setTab('new')}>For you</button>
          <button type="button" aria-pressed={tab === 'proven'} onClick={() => setTab('proven')}>Proven</button>
        </div>
      </header>
      <Stories />
      <Feed posts={shown} />
    </div>
  );
}
