'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EchoMark } from './EchoMark';
import { Icon, type IconName } from './Icon';
import dynamic from 'next/dynamic';
import { OasisFab } from './OasisFab';
import { OfflineNote } from './Offline';
import { useLocal } from '@/lib/bus';
import { useT } from '@/i18n';
import type { Key } from '@/i18n/en';

/** Oasis's panel downloads only when someone opens it, so every screen starts lighter. */
const OasisSheet = dynamic(() => import('./Oasis').then((m) => m.OasisSheet), { ssr: false });
/** Keyboard shortcuts download only on screens with a keyboard and mouse, never on a phone. */
const Shortcuts = dynamic(() => import('./Shortcuts').then((m) => m.Shortcuts), { ssr: false });

type Tab = { href: string; label: Key; icon: IconName; plus?: boolean };
const TABS: Tab[] = [
  { href: '/', label: 'tab.home', icon: 'home' },
  { href: '/discover', label: 'tab.discover', icon: 'compass' },
  { href: '/new', label: 'tab.post', icon: 'plus', plus: true },
  { href: '/solve', label: 'tab.solve', icon: 'bolt' },
  { href: '/you', label: 'tab.you', icon: 'user' },
];

const isOn = (path: string, href: string) =>
  href === '/' ? path === '/' || path.startsWith('/post') : path === href || path.startsWith(href + '/') || (href === '/discover' && path.startsWith('/contributors'));

/** Sign up, sign in, joining as a helper and asking a helper are focused: no tabs, no Oasis button, one Close. */
const FOCUSED = ['/join', '/login', '/contributors'];
const isFocused = (path: string) => FOCUSED.includes(path) || path.startsWith('/help/ask/') || path.startsWith('/report/') || path.startsWith('/invest/');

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
  // Any screen can open Oasis (the About Oasis page's Ask Oasis button) with one window event.
  useEffect(() => { const open = () => setOasis(true); window.addEventListener('echo:oasis', open); return () => window.removeEventListener('echo:oasis', open); }, []);
  const t = useT();
  const keys = useLocal(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches, false);
  if (/^\/solve\/[^/]+/.test(path) || path === '/new') return <><OfflineNote />{children}</>;
  if (isFocused(path)) return (
    <div className="e-focus">
      <OfflineNote />
      <header className="e-ftop">
        <button type="button" className="pe-ib e-fclose" aria-label={t('action.close')} onClick={() => (window.history.length > 1 ? r.back() : r.push('/'))}><Icon name="close" size={24} /></button>
      </header>
      <main>{children}</main>
    </div>
  );
  return (
    <div className="e-app">
      <OfflineNote />
      <aside className="e-rail" aria-label={t('nav.main')}>
        <Link href="/" className="e-brand"><EchoMark size={30} /><span className="e-rlt">Tornship</span></Link>
        {TABS.map((tab) => (
          <Link key={tab.href} href={tab.href} className={'e-rl' + (tab.plus ? ' plus' : '')} title={t(tab.label)} aria-current={isOn(path, tab.href) ? 'page' : undefined}><Icon name={tab.icon} size={24} /><span className="e-rlt">{t(tab.label)}</span></Link>
        ))}
      </aside>
      <main className="e-main">{children}</main>
      <OasisFab away={hideFab} onOpen={() => setOasis(true)} />
      {oasis && <OasisSheet onClose={() => setOasis(false)} />}
      {keys && <Shortcuts />}
      <nav className="e-nav" aria-label={t('nav.main')}>
        {TABS.map((tab) => tab.plus
          ? <Link key={tab.href} href={tab.href} className="e-plus" aria-label={t('tab.post_label')} aria-current={isOn(path, tab.href) ? 'page' : undefined}><span><Icon name="plus" size={26} /></span></Link>
          : <Link key={tab.href} href={tab.href} aria-current={isOn(path, tab.href) ? 'page' : undefined}><span className="e-ni"><Icon name={tab.icon} size={24} /></span>{t(tab.label)}</Link>)}
      </nav>
    </div>
  );
}
