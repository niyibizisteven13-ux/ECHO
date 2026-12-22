'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { GOALS, type GoalIcon } from '@/lib/goals';
import { Icon, type IconName } from './Icon';

const P = (d: string) => <path d={d} />;
/** Line icons only the goals use, kept here so other screens do not download them. Same 24px grid and stroke as Icon. */
const OWN: Partial<Record<GoalIcon, ReactNode>> = {
  heart: P('M12 20s-7.5-4.6-9-9.3C2 7.4 4.3 4.5 7.5 4.5c1.9 0 3.4 1 4.5 2.6 1.1-1.6 2.6-2.6 4.5-2.6 3.2 0 5.5 2.9 4.5 6.2-1.5 4.7-9 9.3-9 9.3z'),
  equal: <><circle cx="12" cy="12" r="9" /><path d="M8 10h8M8 14h8" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  wave: P('M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 21c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2'),
  scale: P('M12 3v18M7 21h10M4 7h16M6 7l-3 6a3 3 0 0 0 6 0zM18 7l-3 6a3 3 0 0 0 6 0z'),
};

function GoalGlyph({ name }: { name: GoalIcon }) {
  const own = OWN[name];
  if (!own) return <Icon name={name as IconName} size={28} />;
  return <svg viewBox="0 0 24 24" width={28} height={28} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{own}</svg>;
}

/** The row on top of Home: Post, then the 17 Global Goals as topics. Tap one to see its posts, tap it again to see all. */
export function Topics({ goal, onGoal }: { goal: string | null; onGoal: (id: string | null) => void }) {
  return (
    <nav className="st-row" aria-label="Topics">
      <Link href="/new" className="st-item">
        <span className="st-ring add"><span className="st-in"><Icon name="plus" size={26} /></span></span>
        <small>Post</small>
      </Link>
      {GOALS.map((g) => (
        <button key={g.id} type="button" className="st-item st-goal" aria-pressed={goal === g.id} onClick={() => onGoal(goal === g.id ? null : g.id)}>
          <span className="st-ring"><span className="st-in" aria-hidden="true"><GoalGlyph name={g.icon} /></span></span>
          <small>{g.short}</small>
        </button>
      ))}
    </nav>
  );
}
