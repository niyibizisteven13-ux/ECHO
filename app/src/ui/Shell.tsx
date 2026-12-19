'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { EchoMark } from './EchoMark';
import { Icon, type IconName } from './Icon';
import { OasisButton, OasisSheet } from './Oasis';

type Tab = { href: string; label: string; icon: IconName; plus?: boolean };
const TABS: Tab[] = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/discover', label: 'Discover', icon: 'compass' },
  { href: '/new', label: 'Post', icon: 'plus', plus: true },
  { href: '/solve', label: 'Solve', icon: 'bolt' },
  { href: '/you', label: 'You', icon: 'user' },
];

const isOn = (path: string, href: string) =>
  href === '/' ? path === '/' || path.startsWith('/post') : path === href || path.startsWith(href + '/') || (href === '/discover' && path.startsWith('/contributors'));

/**
 * Viewing is like Instagram (a feed of posts, stories on top); posting is like TikTok (full-screen capture).
 * Echo has its own mark. The Oasis logo is only on the one Oasis button.
 */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? '/';
  const [oasis, setOasis] = useState(false);
  if (/^\/solve\/[^/]+/.test(path) || path === '/new') return <>{children}</>;
  return (
    <div className="e-app">
      <aside className="e-rail" aria-label="Main">
        <Link href="/" className="e-brand"><EchoMark size={30} />Echo</Link>
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={'e-rl' + (t.plus ? ' plus' : '')} aria-current={isOn(path, t.href) ? 'page' : undefined}><Icon name={t.icon} size={24} />{t.label}</Link>
        ))}
      </aside>
      <main className="e-main">{children}</main>
      <OasisButton floating onClick={() => setOasis(true)} />
      {oasis && <OasisSheet onClose={() => setOasis(false)} />}
      <nav className="e-nav" aria-label="Main">
        {TABS.map((t) => t.plus
          ? <Link key={t.href} href={t.href} className="e-plus" aria-label="Post a problem" aria-current={isOn(path, t.href) ? 'page' : undefined}><span><Icon name="plus" size={26} /></span></Link>
          : <Link key={t.href} href={t.href} aria-current={isOn(path, t.href) ? 'page' : undefined}><Icon name={t.icon} size={24} />{t.label}</Link>)}
      </nav>
    </div>
  );
}
