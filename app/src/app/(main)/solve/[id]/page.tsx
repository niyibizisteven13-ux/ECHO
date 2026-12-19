'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Hub } from '@/solve/Hub';
import { OneThing } from '@/solve/OneThing';
import { findProblem, type StoredProblem } from '@/lib/problems';

/** First visit runs the one-thing flow. Once a solve is saved, the project hub shows where you stand; "continue" goes back into the flow. */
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
  if (p === null) return <main className="e-empty"><b>Problem not found</b><button className="e-btn sm" onClick={() => router.push('/')}>Back</button></main>;
  if (!run) return <Hub p={p} onRun={() => setRun(true)} />;
  return <OneThing id={p.id} problem={p} onClose={() => setRun(false)} />;
}
