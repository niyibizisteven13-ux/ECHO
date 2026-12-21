'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { loadMyProfile } from '@/contributors/data';
import { useLocal } from '@/lib/bus';
import { Icon, type IconName } from '@/ui/Icon';
import { OasisMark } from '@/solve/OasisMark';
import { Tick } from '@/ui/Tick';

/** '/c' while the contributor app lives inside the main project, '' when it is served from contributor.<domain>. */
export const BASE = process.env.NEXT_PUBLIC_CONTRIBUTOR_BASE ?? '/c';
export const MAIN_URL = process.env.NEXT_PUBLIC_MAIN_URL ?? '/';
export const cp = (p: string) => (BASE + p) || '/';

const NAV: Array<{ p: string; label: string; icon: IconName }> = [
  { p: '', label: 'Find work', icon: 'compass' },
  { p: '/mine', label: 'My work', icon: 'check' },
  { p: '/profile', label: 'Profile', icon: 'user' },
  { p: '/impact', label: 'Impact', icon: 'spark' },
];

export function CShell({ children }: { children: React.ReactNode }) {
  const path = (usePathname() ?? '/').replace(/\/$/, '') || '/';
  const me = useLocal(() => loadMyProfile(), null);
  const on = (p: string) => path === (BASE + p || '/');
  return (
    <>
      <header className="c-head">
        <div className="c-bar">
          <Link href={cp('')} className="c-logo"><OasisMark size={26} />Tornship<i>Contributors</i></Link>
          <nav className="c-nav" aria-label="Contributor">
            {NAV.map((n) => <Link key={n.p} href={cp(n.p)} aria-current={on(n.p) ? 'page' : undefined}><Icon name={n.icon} size={17} />{n.label}</Link>)}
          </nav>
          <span className="c-sp" />
          <a className="c-back" href={MAIN_URL}>Tornship for solvers</a>
          <Link href={cp('/profile')} className="c-me">
            <span className="c-av" aria-hidden="true">{me ? me.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase() : '?'}</span>
            <span>{me ? <>{me.name} {me.verified && <Tick size={16} />}</> : 'Create profile'}</span>
          </Link>
        </div>
      </header>
      <main className="c-wrap">{children}</main>
    </>
  );
}
