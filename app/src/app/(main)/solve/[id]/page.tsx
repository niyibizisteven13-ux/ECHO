'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { findProblem, type StoredProblem } from '@/lib/problems';

// The page draws nothing until the phone's data is read, so the Solve screen can load in that same moment.
const OneThing = dynamic(() => import('@/solve/OneThing').then((m) => m.OneThing), { ssr: false });

/** Tap Solve and you are in: one screen with the one thing to do now. Oasis plans and counts; no hub, no chooser. */
export default function SolvePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<StoredProblem | null | undefined>(undefined);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setP(findProblem(id) ?? null);
  }, [id]);
  if (p === undefined) return null;
  if (p === null) return <main className="e-empty"><b>Problem not found</b><button className="e-btn sm" onClick={() => router.push('/')}>Back</button></main>;
  return <OneThing id={p.id} problem={p} onClose={() => (window.history.length > 1 ? router.back() : router.push('/solve'))} />;
}
