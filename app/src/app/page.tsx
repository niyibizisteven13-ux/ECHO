'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OasisMark } from '@/solve/OasisMark';
import { SEEDS, loadMine, saveMine, type StoredProblem } from '@/lib/problems';

export default function Home() {
  const router = useRouter();
  const [mine, setMine] = useState<StoredProblem[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMine(loadMine()), []);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (t.length < 5) return;
    const p: StoredProblem = { id: 'p' + Date.now().toString(36), at: Date.now(), title: t.slice(0, 160), body: body.trim().slice(0, 1000) };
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
        <button type="submit" disabled={title.trim().length < 5}>Solve it ›</button>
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
