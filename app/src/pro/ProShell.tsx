'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { loadMyProfile } from '@/contributors/data';
import { useLocal } from '@/lib/bus';
import { Icon, type IconName } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';
import { unread } from './notify';

const TABS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: '/contributors/desk', label: 'Help', icon: 'handshake' },
  { href: '/contributors/desk/post', label: 'Post', icon: 'plus' },
  { href: '/contributors/desk/analyse', label: 'Analyse', icon: 'evidence' },
  { href: '/contributors/desk/posts', label: 'Posts', icon: 'grid' },
  { href: '/contributors/desk/notifications', label: 'Alerts', icon: 'bell' },
];

/** The pro dashboard at contributors.<domain>: one header, five tabs. Only contributors get past the door. */
export function ProShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  const me = useLocal(loadMyProfile, null);
  const path = usePathname() ?? '';
  const fresh = useLocal(() => unread(me), 0, [me?.name]);
  if (!me) return (
    <main className="n-wrap j-wrap">
      <span className="j-ic" aria-hidden="true"><Icon name="handshake" size={64} /></span>
      <h1 className="n-title">Helper desk</h1>
      <Link href="/contributors" className="n-post"><Icon name="plus" size={20} />Join as helper</Link>
      <p className="n-note"><Icon name="lock" size={16} />Only contributors can post to the Tornship feed.</p>
    </main>
  );
  return (
    <main className={'pro' + (wide ? ' wide' : '')}>
      <header className="pro-top">
        <Link href="/you" className="e-ibtn" aria-label="Back"><Icon name="back" size={22} /></Link>
        <div className="pro-id">
          <h1>Pro dashboard</h1>
          <small>{me.name}{me.verified ? <Verified size={14} /> : ' · Not verified yet'}</small>
        </div>
      </header>
      <nav className="pro-tabs" aria-label="Dashboard">
        {TABS.map((t) => {
          const on = path === t.href;
          return <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={on ? 'on' : ''}><Icon name={t.icon} size={20} />{t.label}{t.icon === 'bell' && fresh > 0 && !on && <span className="pro-badge">{fresh}</span>}</Link>;
        })}
      </nav>
      {children}
    </main>
  );
}

export const useMe = () => useLocal(loadMyProfile, null);
