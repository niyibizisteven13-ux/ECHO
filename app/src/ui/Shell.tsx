'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EchoMark } from './EchoMark';
import { Icon, type IconName } from './Icon';
import dynamic from 'next/dynamic';
import { OasisFab } from './OasisFab';

/** Oasis's panel downloads only when someone opens it, so every screen starts lighter. */
const OasisSheet = dynamic(() => import('./Oasis').then((m) => m.OasisSheet), { ssr: false });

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

/** Sign up, sign in, joining as a helper and asking a helper are focused: no tabs, no Oasis button, one Close. */
const FOCUSED = ['/join', '/login', '/contributors'];
const isFocused = (path: string) => FOCUSED.includes(path) || path.startsWith('/help/ask/');

/** True while the person scrolls down (the Oasis button steps aside so it never covers what they read). */
function useScrollingDown() {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (y > last + 8 && y > 80) setDown(true);
      else if (y < last - 8 || y < 80) setDown(false);
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return down;
}

/**
 * Viewing is like Instagram (a feed of posts, stories on top); posting is like an Instagram post (select, edit, share).
 * Echo has its own mark. The Oasis logo is only on the one Oasis button.
 */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? '/';
  const r = useRouter();
  const [oasis, setOasis] = useState(false);
  const hideFab = useScrollingDown();
  if (/^\/solve\/[^/]+/.test(path) || path === '/new') return <>{children}</>;
  if (isFocused(path)) return (
    <div className="e-focus">
      <header className="e-ftop">
        <button type="button" className="pe-ib e-fclose" aria-label="Close" onClick={() => (window.history.length > 1 ? r.back() : r.push('/'))}><Icon name="close" size={24} /></button>
      </header>
      <main>{children}</main>
    </div>
  );
  return (
    <div className="e-app">
      <aside className="e-rail" aria-label="Main">
        <Link href="/" className="e-brand"><EchoMark size={30} /><span className="e-rlt">Echo</span></Link>
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={'e-rl' + (t.plus ? ' plus' : '')} title={t.label} aria-current={isOn(path, t.href) ? 'page' : undefined}><Icon name={t.icon} size={24} /><span className="e-rlt">{t.label}</span></Link>
        ))}
      </aside>
      <main className="e-main">{children}</main>
      <OasisFab away={hideFab} onOpen={() => setOasis(true)} />
      {oasis && <OasisSheet onClose={() => setOasis(false)} />}
      <nav className="e-nav" aria-label="Main">
        {TABS.map((t) => t.plus
          ? <Link key={t.href} href={t.href} className="e-plus" aria-label="Post a problem" aria-current={isOn(path, t.href) ? 'page' : undefined}><span><Icon name="plus" size={26} /></span></Link>
          : <Link key={t.href} href={t.href} aria-current={isOn(path, t.href) ? 'page' : undefined}><span className="e-ni"><Icon name={t.icon} size={24} /></span>{t.label}</Link>)}
      </nav>
    </div>
  );
}
