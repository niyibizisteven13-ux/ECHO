'use client';
import Link from 'next/link';
import { CATEGORIES } from '@/lib/problems';
import { OasisMark } from '@/solve/OasisMark';
import { Art } from './Art';
import { useActive } from './hooks';
import { Icon } from './Icon';

/** Round shortcuts at the top of Home: Oasis, my projects, and each topic. */
export function Stories({ cat, onCat }: { cat: string; onCat: (c: string) => void }) {
  const active = useActive().filter((a) => a.pct < 100).slice(0, 4);
  return (
    <div className="e-st" aria-label="Shortcuts">
      <Link href="/new" className="e-s"><span className="e-ring2 add"><span className="in"><Icon name="plus" size={26} /></span></span><small>Report</small></Link>
      <Link href="/solve" className="e-s"><span className="e-ring2 off"><span className="in"><OasisMark size={34} /></span></span><small>Oasis</small></Link>
      {active.map((a) => (
        <Link key={a.id} href={'/solve/' + a.id} className="e-s"><span className="e-ring2" style={{ ['--pg' as string]: a.pct }}><span className="in"><b>{a.pct}%</b></span></span><small>{a.title.split(' ').slice(0, 2).join(' ')}</small></Link>
      ))}
      {CATEGORIES.filter((c) => c.id !== 'other').map((c) => (
        <button key={c.id} className={'e-s' + (cat === c.id ? ' on' : '')} onClick={() => onCat(cat === c.id ? 'all' : c.id)} aria-pressed={cat === c.id}>
          <span className="e-ring2 cat"><span className="in"><Art id={'story-' + c.id} category={c.id} /></span></span><small>{c.label}</small>
        </button>
      ))}
    </div>
  );
}
