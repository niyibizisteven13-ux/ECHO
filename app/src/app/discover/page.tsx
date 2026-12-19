'use client';
import Link from 'next/link';
import { useState } from 'react';
import { businessPotential, problemConfidence, solutionEvidence, statusOf } from '@/evidence/score';
import { evidenceFor, loadMe, solutionFor, CATEGORIES, type StoredProblem } from '@/lib/problems';
import { Meters } from '@/ui/Meters';
import { useProblems } from '@/ui/hooks';

interface Row { p: StoredProblem; conf: number; biz: number; sol: number }

export default function Discover() {
  const posts = useProblems();
  const [cat, setCat] = useState('all');
  // Read what this person added on this device so the ranking matches the cards.
  const rows: Row[] = posts.map((p) => {
    const e = evidenceFor(p, loadMe(p.id));
    return { p, conf: problemConfidence(e, p.origin ?? 'community'), biz: businessPotential(e), sol: solutionEvidence(solutionFor(p.id)) };
  }).filter((r) => cat === 'all' || r.p.category === cat).sort((a, b) => b.biz + b.conf - (a.biz + a.conf));
  const verified = rows.filter((r) => r.conf >= 50 && r.biz >= 30);
  const early = rows.filter((r) => !verified.includes(r));
  const card = (r: Row) => (
    <Link key={r.p.id} href={'/post/' + r.p.id} className="e-opp">
      <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <span className="e-pill ac">{statusOf(r.conf)}</span>
        {r.p.sample && <span className="e-pill">Sample</span>}
        {r.p.area && <span className="e-pill">{r.p.area}</span>}
      </div>
      <h3>{r.p.title}</h3>
      <Meters conf={r.conf} biz={r.biz} sol={r.sol} />
    </Link>
  );
  return (
    <>
      <div className="e-pad" style={{ paddingBottom: 0 }}>
        <h1 className="e-h1">Discover</h1>
        <p className="e-p" style={{ marginTop: 6 }}>Problems ranked by evidence that people would pay, not by popularity.</p>
      </div>
      <div className="e-chips">
        <button className="e-chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>All</button>
        {CATEGORIES.map((c) => <button key={c.id} className="e-chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
      </div>
      <div className="e-sec"><span className="e-h2">Verified opportunities</span></div>
      {verified.length ? verified.map(card) : <div className="e-empty"><b>None yet</b>An opportunity needs confirmed people and some who would pay.</div>}
      <div className="e-sec"><span className="e-h2">Still early</span></div>
      {early.map(card)}
    </>
  );
}
