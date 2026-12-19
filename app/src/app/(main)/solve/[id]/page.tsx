'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Hub } from '@/solve/Hub';
import { SolveFlow } from '@/solve/SolveFlow';
import { findProblem, type StoredProblem } from '@/lib/problems';

export default function SolvePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<StoredProblem | null | undefined>(undefined);
  const [run, setRun] = useState<boolean | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setP(findProblem(id) ?? null);
    try { setRun(!localStorage.getItem('echo:solve:' + id)); } catch { setRun(true); }
  }, [id]);
  if (p === undefined || run === null) return null;
  if (p === null) return <main className="home"><p className="hsub">Problem not found.</p><button className="scbtn" onClick={() => router.push('/')}>Back</button></main>;
  if (!run) return <Hub p={p} onRun={() => setRun(true)} />;
  return <SolveFlow id={p.id} problem={p} onClose={() => setRun(false)} />;
}
