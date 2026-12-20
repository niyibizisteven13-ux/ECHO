import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/**
 * A calm full screen for "nothing here" moments: not found, offline, something broke.
 * One line icon, a title of four words or fewer, one sentence, one main action.
 */
export function StateScreen({ icon, title, text, action, more }: {
  icon: IconName; title: string; text: string;
  action: ReactNode; more?: { href: string; label: string };
}) {
  return (
    <main className="st" aria-labelledby="st-title">
      <span className="st-mark" aria-hidden="true"><Icon name={icon} size={30} /></span>
      <h1 id="st-title">{title}</h1>
      <p>{text}</p>
      <div className="st-act">
        {action}
        {more && <Link href={more.href} className="e-btn ghost">{more.label}</Link>}
      </div>
    </main>
  );
}
