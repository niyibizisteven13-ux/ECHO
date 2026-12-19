'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useActive } from './hooks';
import { OasisMark } from '@/solve/OasisMark';
import { Icon, type IconName } from './Icon';

const TABS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/discover', label: 'Discover', icon: 'compass' },
  { href: '/solve', label: 'Solve', icon: 'bolt' },
  { href: '/contributors', label: 'Contributors', icon: 'users' },
  { href: '/you', label: 'You', icon: 'user' },
];

const active = (path: string, href: string) => (href === '/' ? path === '/' || path.startsWith('/post') || path === '/new' : path === href || path.startsWith(href + '/'));

/** The next action across my projects, for the side panel. */
function useNext() {
  const a = useActive().find((x) => x.pct < 100);
  return a ? { id: a.id, title: a.title, ask: a.ask } : null;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? '/';
  const next = useNext();
  // The Solve path is a full-screen experience with its own close button.
  if (/^\/solve\/[^/]+/.test(path)) return <>{children}</>;
  return (
    <div className="e-app">
      <aside className="e-rail" aria-label="Main">
        <Link href="/" className="e-brand"><OasisMark size={34} />Echo</Link>
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className="e-rl" aria-current={active(path, t.href) ? 'page' : undefined}><Icon name={t.icon} size={24} />{t.label}</Link>
        ))}
        <Link href="/new" className="e-btn pri e-cta"><Icon name="plus" size={18} />Report a problem</Link>
      </aside>

      <div className="e-main">
        <header className="e-top">
          <Link href="/" className="e-brand"><OasisMark size={30} />Echo</Link>
          <div className="e-ic"><Link href="/new" className="e-ibtn" aria-label="Report a problem"><Icon name="plus" size={20} /></Link></div>
        </header>
        <main>{children}</main>
      </div>

      <aside className="e-side" aria-label="Oasis">
        <div className="e-card hl" style={{ margin: 0 }}>
          <div className="e-h2" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><OasisMark size={18} />Oasis</div>
          {next ? (<>
            <p style={{ margin: '10px 0 4px', fontWeight: 800, fontSize: 18, lineHeight: 1.3 }}>{next.ask.text}</p>
            <p className="e-p" style={{ fontSize: 13.5 }}>{next.title}</p>
            <Link href={'/solve/' + next.id} className="e-btn pri sm" style={{ marginTop: 12 }}>{next.ask.cta}</Link>
          </>) : (<>
            <p style={{ margin: '10px 0 12px', fontWeight: 700, fontSize: 17, lineHeight: 1.3 }}>Pick a problem that is real, then tap Solve.</p>
            <Link href="/discover" className="e-btn pri sm">Find an opportunity</Link>
          </>)}
        </div>
        <div className="e-card" style={{ margin: 0 }}>
          <div className="e-h2">How Echo measures progress</div>
          <p className="e-p" style={{ marginTop: 8, fontSize: 14 }}>Not views or likes. Problem confirmed, customer interviewed, order, payment, repeat customer.</p>
        </div>
      </aside>

      <nav className="e-nav" aria-label="Main">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} aria-current={active(path, t.href) ? 'page' : undefined}><Icon name={t.icon} size={24} />{t.label}</Link>
        ))}
      </nav>
    </div>
  );
}
