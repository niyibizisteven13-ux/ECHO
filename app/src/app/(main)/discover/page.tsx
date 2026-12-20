'use client';
import Link from 'next/link';
import { Icon } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { businessPotential, problemConfidence } from '@/evidence/score';
import { roleLabel } from '@/contributors/types';
import { CATEGORIES, evidenceFor, loadMe } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { useContributors, useProblems } from '@/ui/hooks';
import { Tile } from '@/ui/Tile';
import { Em, Glyph } from '@/ui/Glyph';

const initials = (n: string) => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();

export default function DiscoverPage() {
  return <Suspense><Discover /></Suspense>;
}

function Discover() {
  const params = useSearchParams();
  const posts = useProblems();
  const people = useContributors();
  const [seg, setSeg] = useState<'problems' | 'people'>(params.get('show') === 'people' ? 'people' : 'problems');
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const score = (p: (typeof posts)[number]) => { const e = evidenceFor(p, loadMe(p.id)); return problemConfidence(e, p.origin ?? 'community') + businessPotential(e); };
  const shown = posts
    .filter((p) => (cat === 'all' || p.category === cat) && (!q || `${p.title} ${p.area ?? ''}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => score(b) - score(a));
  return (
    <>
      <div className="d-head">
        <input className="d-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" />
        <div className="r-tabs solid" role="group" aria-label="Show">
          <button type="button" aria-pressed={seg === 'problems'} onClick={() => setSeg('problems')}>Problems</button>
          <button type="button" aria-pressed={seg === 'people'} onClick={() => setSeg('people')}>People</button>
        </div>
      </div>
      <h1 className="e-sr">Discover</h1>
      {seg === 'problems' ? (<>
        <div className="d-cats" role="group" aria-label="Topic">
          <button type="button" className="d-cat" aria-pressed={cat === 'all'} onClick={() => setCat('all')}><span aria-hidden="true"><Glyph e="🌍" /></span>All</button>
          {CATEGORIES.map((c) => <button key={c.id} type="button" className="d-cat" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}><span aria-hidden="true"><Glyph e={CAT_EMOJI[c.id]} size={26} /></span>{c.label}</button>)}
        </div>
        {shown.length ? <div className="g-grid">{shown.map((p) => <Tile key={p.id} p={p} />)}</div> : <div className="e-empty"><b>Nothing here</b></div>}
      </>) : (<>
        <ul className="d-people">
          {people.map((c) => (
            <li key={c.id} className="d-person">
              <span className="e-av" aria-hidden="true">{initials(c.name)}</span>
              <div><b>{c.name}{c.verified && <Verified size={16} />}</b><small><Icon name="pin" size={14} />{c.location} · {c.roles.map(roleLabel).slice(0, 2).join(', ')}</small></div>
            </li>
          ))}
        </ul>
        <div style={{ padding: '4px 16px 24px' }}><Link href="/contributors" className="e-btn pri wide"><Em>{"🙌 Join as helper"}</Em></Link></div>
      </>)}
    </>
  );
}
