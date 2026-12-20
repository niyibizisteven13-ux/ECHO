'use client';
import { useState } from 'react';
import { businessPotential, problemConfidence } from '@/evidence/score';
import { follows } from '@/accounts/account';
import { evidenceFor, loadMe } from '@/lib/problems';
import { EchoMark } from '@/ui/EchoMark';
import { Feed, Stories } from '@/ui/Feed';
import { HomeSide } from '@/ui/HomeSide';
import { useAccount, useProblems } from '@/ui/hooks';

/** Home, like Instagram: my projects as stories, then a feed of problem posts. "Following" shows my topics and area; "Proven" puts the strongest evidence first; "Pitches" shows ideas that need backing. */
export default function Home() {
  const posts = useProblems();
  const account = useAccount();
  const [tab, setTab] = useState<'new' | 'following' | 'proven' | 'pitch'>('new');
  const canFollow = !!account && (account.topics.length > 0 || !!account.area);
  const hasPitch = posts.some((p) => p.pitch);
  const shown = tab === 'new' ? posts : tab === 'pitch' ? posts.filter((p) => p.pitch) : tab === 'following' ? posts.filter((p) => follows(account, p)) : [...posts].sort((a, b) => {
    const s = (p: typeof a) => { const e = evidenceFor(p, loadMe(p.id)); return problemConfidence(e, p.origin ?? 'community') + businessPotential(e); };
    return s(b) - s(a);
  });
  return (
    <div className="hm-wrap">
    <div className="f-page">
      <header className="f-top">
        <h1 className="f-brand"><EchoMark size={28} />Echo</h1>
        <div className="f-tabs" role="group" aria-label="Feed">
          <button type="button" aria-pressed={tab === 'new'} onClick={() => setTab('new')}>For you</button>
          {canFollow && <button type="button" aria-pressed={tab === 'following'} onClick={() => setTab('following')}>Following</button>}
          <button type="button" aria-pressed={tab === 'proven'} onClick={() => setTab('proven')}>Proven</button>
          {hasPitch && <button type="button" aria-pressed={tab === 'pitch'} onClick={() => setTab('pitch')}>Pitches</button>}
        </div>
      </header>
      <Stories />
      <Feed posts={shown} />
    </div>
    <HomeSide />
    </div>
  );
}
