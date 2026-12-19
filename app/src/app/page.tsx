'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OasisMark } from '@/solve/OasisMark';
import { summary } from '@/solve/dashboard';
import type { SolveState } from '@/solve/engine';
import { SEEDS, loadMine, saveMine, type StoredProblem } from '@/lib/problems';

type Row = { p: StoredProblem; s: SolveState | null };

export default function Home() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    const mine = loadMine();
    const load = (p: StoredProblem): Row => {
      try { const raw = localStorage.getItem(`echo:solve:${p.id}`); return { p, s: raw ? (JSON.parse(raw) as SolveState) : null }; } catch { return { p, s: null }; }
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows([...mine, ...SEEDS].map(load));
  }, []);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (t.length < 5) return;
    const p: StoredProblem = { id: 'p' + Date.now().toString(36), at: Date.now(), title: t.slice(0, 160), body: body.trim().slice(0, 1000) };
    saveMine([p, ...loadMine()]);
    router.push('/solve/' + p.id);
  };

  const started = rows.filter((r) => r.s);
  const fresh = rows.filter((r) => !r.s);
  return (
    <main className="home">
      <header className="hhead"><OasisMark size={34} /><h1>Echo</h1></header>
      <p className="hsub">Tell Echo the problem. Echo does the rest and asks you only a few things.</p>
      <form className="hform" onSubmit={create}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is the problem?" maxLength={160} aria-label="Problem title" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Who has it, and what happens? (optional)" maxLength={1000} rows={2} aria-label="Details" />
        <button type="submit" disabled={title.trim().length < 5}>Start ›</button>
      </form>

      {started.length > 0 && <>
        <h2 className="hh2">Needs you</h2>
        <ul className="hlist">
          {started.map(({ p, s }) => { const m = summary(s!); return (
            <li key={p.id} className="dcard">
              <Link href={'/solve/' + p.id}>
                <div className="drow"><b>{p.title}</b><span className="dpct">{m.pct}%</span></div>
                <div className="cbar"><i style={{ width: m.pct + '%' }} /></div>
                <p className="dask">{m.ask.text}</p>
                <span className="dcta">{m.ask.cta} ›</span>
              </Link>
              <details className="ddo"><summary>Echo is doing</summary><ul>{m.lines.map((l) => <li key={l}>{l}</li>)}</ul></details>
            </li>); })}
        </ul>
      </>}

      <h2 className="hh2">{started.length ? 'More problems' : 'Try one'}</h2>
      <ul className="hlist">
        {fresh.map(({ p }) => (
          <li key={p.id}><Link href={'/solve/' + p.id}><b>{p.title}</b><small>{[p.area, p.sample ? 'Sample' : null].filter(Boolean).join(' · ')}</small></Link></li>
        ))}
      </ul>
    </main>
  );
}
