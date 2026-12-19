'use client';
import Link from 'next/link';
import { Icon } from '@/ui/Icon';
import { useActive } from '@/ui/hooks';
import { Em, Glyph } from '@/ui/Glyph';

/** Solve: each project shows only its one next step. */
export default function SolveTab() {
  const active = useActive();
  return (
    <>
      <div className="e-pad" style={{ paddingBottom: 0 }}><h1 className="e-h1">Solve</h1></div>
      {active.length === 0 ? (
        <div className="s-empty">
          <span aria-hidden="true"><Glyph e="⚡" /></span>
          <b>No project yet</b>
          <Link href="/discover" className="e-btn pri"><Icon name="compass" size={18} />Find a problem</Link>
        </div>
      ) : (
        <ul className="s-list">
          {active.map((a) => (
            <li key={a.id}>
              <Link href={a.state || !a.ask.cta.includes('team') ? '/solve/' + a.id : '/team/' + a.id} className="s-card">
                <span className="e-ring" style={{ ['--p' as string]: a.pct }} data-p={a.pct + '%'} aria-hidden="true" />
                <span className="s-txt"><b><Em>{a.ask.text}</Em></b><small>{a.title}</small></span>
                <Icon name="chev" size={22} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
