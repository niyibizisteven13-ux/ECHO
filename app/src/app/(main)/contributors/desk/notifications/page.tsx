'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocal } from '@/lib/bus';
import { loadSeen, markSeen, notes, type Note } from '@/pro/notify';
import { ProShell, useMe } from '@/pro/ProShell';
import { Icon } from '@/ui/Icon';
import { ago } from '@/ui/usePost';

/** Pro dashboard, Notifications: help requests waiting on me, reactions to my posts, new questions to analyse. */
export default function ProNotifications() {
  const me = useMe();
  const list = useLocal(() => notes(me), [] as Note[], [me?.name]);
  const [seen, setSeen] = useState<number | null>(null);
  // Remember what was new when the page opened, then mark everything seen.
  useEffect(() => {
    if (!me) return;
    const s = loadSeen();
    const t = setTimeout(() => { setSeen(s); markSeen(); }, 0);
    return () => clearTimeout(t);
  }, [me]);
  return (
    <ProShell>
      <h2 className="pro-h">Notifications</h2>
      {list.length === 0 ? <div className="e-empty"><b>All caught up</b>Help requests, me too on your posts and new questions show here.</div> : (
        <ul className="pr-list">
          {list.map((n) => (
            <li key={n.id} className={'pr-row nt-row' + (seen !== null && n.at > seen ? ' new' : '')}>
              <Link href={n.href} className="pr-main">
                <span className="h-av" aria-hidden="true"><Icon name={n.icon} size={20} /></span>
                <span className="pr-t"><b>{n.text}</b><small>{ago(n.at)}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="n-note"><Icon name="bell" size={16} />Practice: nothing is sent to your phone yet.</p>
    </ProShell>
  );
}
