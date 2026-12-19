'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OasisMark } from '@/solve/OasisMark';
import { triage } from '@/brain/triage';
import { SEEDS, loadMine, saveMine, type StoredProblem } from '@/lib/problems';

export default function Home() {
  const router = useRouter();
  const [mine, setMine] = useState<StoredProblem[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMine(loadMine()), []);

  const tri = title.trim().length >= 5 ? triage({ title, body }) : null;
  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tri || !tri.ok) return;
    const p: StoredProblem = { id: 'p' + Date.now().toString(36), at: Date.now(), title: tri.problem.title, body: tri.problem.body };
    saveMine([p, ...mine]);
    router.push('/solve/' + p.id);
  };

  const all = [...mine, ...SEEDS];
  return (
    <main className="home">
      <header className="hhead"><OasisMark size={34} /><h1>Echo</h1></header>
      <p className="hsub">Turn a problem into a fix or a first customer.</p>
      <form className="hform" onSubmit={create}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is the problem?" maxLength={160} aria-label="Problem title" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Who has it, and what happens? (optional)" maxLength={1000} rows={3} aria-label="Details" />
        {tri && <p className={tri.ok ? 'hpath' : 'hwarn'} role={tri.ok ? undefined : 'alert'}>{tri.message}</p>}
        <button type="submit" disabled={!tri || !tri.ok}>Solve it ›</button>
      </form>
      <h2 className="hh2">Problems</h2>
      <ul className="hlist">
        {all.map((p) => (
          <li key={p.id}><Link href={'/solve/' + p.id}><b>{p.title}</b><small>{[p.area, p.sample ? 'Sample' : null].filter(Boolean).join(' · ')}</small></Link></li>
        ))}
      </ul>
    </main>
  );
}
