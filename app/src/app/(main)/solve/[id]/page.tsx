'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SolveFlow } from '@/solve/SolveFlow';
import { findProblem, type StoredProblem } from '@/lib/problems';

export default function SolvePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<StoredProblem | null | undefined>(undefined);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setP(findProblem(id) ?? null), [id]);
  if (p === undefined) return null;
  if (p === null) return <main className="home"><p className="hsub">Problem not found.</p><button className="scbtn" onClick={() => router.push('/')}>Back</button></main>;
  return <SolveFlow id={p.id} problem={p} onClose={() => router.push('/solve')} />;
}
