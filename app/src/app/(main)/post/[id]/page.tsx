'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { nextRung } from '@/evidence/score';
import { findProblem } from '@/lib/problems';
import { useLocal } from '@/lib/bus';
import { Icon } from '@/ui/Icon';
import { Ladder } from '@/ui/Meters';
import { PostCard } from '@/ui/PostCard';
import { BackSheet, SolveSheet } from '@/ui/sheets';
import { usePost } from '@/ui/usePost';
import type { StoredProblem } from '@/lib/problems';

function Detail({ p }: { p: StoredProblem }) {
  const { ev, sol, stop } = usePost(p);
  const [solve, setSolve] = useState(false);
  const [back, setBack] = useState(false);
  const n = nextRung(ev, sol);
  return (
    <>
      <div style={{ padding: '12px 16px 0' }}><Link href="/" className="e-btn sm ghost"><Icon name="back" size={16} />Back</Link></div>
      <PostCard p={p} detail />
      <section className="e-card">
        <div className="e-h2">Proof so far</div>
        <div style={{ marginTop: 14 }}><Ladder e={ev} s={sol} /></div>
        <p className="e-p" style={{ marginTop: 14 }}>{stop.stop ? stop.reason : n ? `Next proof needed: ${n.label.toLowerCase()}.` : 'Every step is proven.'}</p>
      </section>
      <div className="e-sticky" style={p.pitch ? { display: 'flex', gap: 10 } : undefined}>
        {p.pitch && <button className="e-btn pri wide" onClick={() => setBack(true)}><Icon name="users" size={18} />Back this idea</button>}
        <button className={'e-btn wide' + (p.pitch ? '' : ' pri')} onClick={() => setSolve(true)}><Icon name="bolt" size={18} />{p.pitch ? 'Solve' : 'Solve this'}</button>
      </div>
      {back && <BackSheet p={p} onClose={() => setBack(false)} />}
      {solve && <SolveSheet p={p} onClose={() => setSolve(false)} />}
    </>
  );
}

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const p = useLocal(() => findProblem(id) ?? null, undefined as StoredProblem | null | undefined, [id]);
  if (p === undefined) return <div className="e-pad"><div className="e-skel" style={{ height: 220 }} /></div>;
  if (p === null) return <div className="e-empty"><b>Post not found</b><Link href="/" className="e-btn sm">Back home</Link></div>;
  return <Detail p={p} />;
}
