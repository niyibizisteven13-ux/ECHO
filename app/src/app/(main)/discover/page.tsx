'use client';
import Link from 'next/link';
import { useState } from 'react';
import { businessPotential, problemConfidence, solutionEvidence, statusOf } from '@/evidence/score';
import { evidenceFor, loadMe, solutionFor, CATEGORIES, type StoredProblem } from '@/lib/problems';
import { Art } from '@/ui/Art';
import { useProblems } from '@/ui/hooks';
import { Tick } from '@/ui/Tick';

interface Row { p: StoredProblem; conf: number; biz: number; sol: number }

export default function Discover() {
  const posts = useProblems();
  const [cat, setCat] = useState('all');
  const rows: Row[] = posts.map((p) => {
    const e = evidenceFor(p, loadMe(p.id));
    return { p, conf: problemConfidence(e, p.origin ?? 'community'), biz: businessPotential(e), sol: solutionEvidence(solutionFor(p.id)) };
  }).filter((r) => cat === 'all' || r.p.category === cat).sort((a, b) => b.biz + b.conf - (a.biz + a.conf));
  const verified = rows.filter((r) => r.conf >= 50 && r.biz >= 30);
  const early = rows.filter((r) => !verified.includes(r));
  const tile = (r: Row, big = false) => (
    <Link key={r.p.id} href={'/post/' + r.p.id} className={'e-tile' + (big ? ' big' : '')} aria-label={r.p.title}>
      <Art id={r.p.id} category={r.p.category} />
      <span className="b"><span className="sc">{r.conf >= 70 && <Tick size={14} label="Verified problem" />}{r.biz} <span style={{ opacity: .6, fontWeight: 600 }}>potential</span></span>{r.p.sample && <span className="sc">Sample</span>}</span>
      <span className="t">{r.p.title}<small style={{ display: 'block', fontWeight: 600, opacity: .7, fontSize: 12, marginTop: 4 }}>{statusOf(r.conf)}{r.p.area ? ' · ' + r.p.area : ''}</small></span>
    </Link>
  );
  return (
    <>
      <div className="e-pad" style={{ paddingBottom: 0 }}>
        <h1 className="e-h1">Discover</h1>
        <p className="e-p" style={{ marginTop: 6 }}>Ranked by proof that people would pay, not by popularity.</p>
      </div>
      <div className="e-chips">
        <button className="e-chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>All</button>
        {CATEGORIES.map((c) => <button key={c.id} className="e-chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
      </div>
      <div className="e-sectitle"><Tick size={20} /><h2>Verified opportunities</h2></div>
      {verified.length ? <div className="e-gr">{verified.map((r, i) => tile(r, i === 0))}</div> : <div className="e-empty"><b>None yet</b>An opportunity needs confirmed people and some who would pay.</div>}
      {early.length > 0 && <><div className="e-sectitle"><h2>Still early</h2></div><div className="e-gr nb">{early.map((r) => tile(r))}</div></>}
    </>
  );
}
