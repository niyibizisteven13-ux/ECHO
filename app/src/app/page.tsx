'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { Origin } from '@/evidence/types';
import { Icon } from '@/ui/Icon';
import { PostCard } from '@/ui/PostCard';
import { useActive, useProblems } from '@/ui/hooks';

const FILTERS: Array<{ id: string; label: string; test: (o: Origin) => boolean }> = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'direct', label: 'From people', test: (o) => o === 'direct' || o === 'community' },
  { id: 'signals', label: 'Signals', test: (o) => o === 'social' || o === 'journalism' || o === 'research' },
  { id: 'challenges', label: 'Challenges', test: (o) => o === 'organization' },
  { id: 'updates', label: 'Updates', test: (o) => o === 'update' },
];

export default function Home() {
  const posts = useProblems();
  const active = useActive();
  const [f, setF] = useState('all');
  const test = FILTERS.find((x) => x.id === f)!.test;
  const shown = posts.filter((p) => test(p.origin ?? 'community'));
  const first = active.find((a) => a.pct < 100);
  return (
    <>
      <h1 className="e-sr">Home</h1>
      <Link href="/new" className="e-compose">
        <span className="e-av o"><Icon name="plus" size={20} /></span>
        <span className="e-t">What problem do you see?</span>
        <span className="e-pill ac">Report</span>
      </Link>
      {first && (
        <Link href={'/solve/' + first.id} className="e-card hl" style={{ display: 'block' }}>
          <div className="e-h2" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="bolt" size={16} />Next</div>
          <p style={{ margin: '8px 0 4px', fontSize: 18, fontWeight: 800, lineHeight: 1.3 }}>{first.ask.text}</p>
          <p className="e-p" style={{ fontSize: 13.5 }}>{first.title}</p>
        </Link>
      )}
      <div className="e-chips" role="group" aria-label="Filter posts">
        {FILTERS.map((x) => <button key={x.id} className="e-chip" aria-pressed={f === x.id} onClick={() => setF(x.id)}>{x.label}</button>)}
      </div>
      {shown.length === 0 ? <div className="e-empty"><b>Nothing yet</b><Link href="/new" className="e-btn sm" style={{ marginTop: 10 }}><Icon name="plus" size={18} />Report</Link></div> : shown.map((p) => <PostCard key={p.id} p={p} />)}
    </>
  );
}
