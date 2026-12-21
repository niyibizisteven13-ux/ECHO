'use client';
import Link from 'next/link';
import { useLocal } from '@/lib/bus';
import { PLATFORM_NAME } from '@/lib/embed';
import { evidenceFor, loadMe, loadMine, saveMine, type StoredProblem } from '@/lib/problems';
import { ProShell } from '@/pro/ProShell';
import { EmbedThumb } from '@/ui/EmbedStill';
import { Icon } from '@/ui/Icon';
import { ago } from '@/ui/usePost';

const mine = () => loadMine().filter((p) => p.source?.contributor);

/** Pro dashboard, Posts tab: what I put in the feed, with the counts Echo can see. Nothing invented. */
export default function ProPosts() {
  const list = useLocal(mine, [] as StoredProblem[]);
  const remove = (id: string) => saveMine(loadMine().filter((p) => p.id !== id));
  return (
    <ProShell>
      <h2 className="pro-h">My posts</h2>
      {list.length === 0 ? (
        <div className="e-empty"><b>No posts yet</b><Link href="/contributors/desk/post" className="e-btn sm"><Icon name="plus" size={18} />Post</Link></div>
      ) : (
        <ul className="pr-list">
          {list.map((p) => {
            const e = evidenceFor(p, loadMe(p.id));
            const em = p.media?.kind === 'embed' ? p.media.embed : null;
            return (
              <li key={p.id} className="pr-row">
                <Link href={'/post/' + p.id} className="pr-main">
                  <span className="pr-thumb" aria-hidden="true">{em && <EmbedThumb e={em} title={p.title} />}</span>
                  <span className="pr-t"><b>{p.title}</b><small>{[em ? PLATFORM_NAME[em.platform] : '', ago(p.at), `${e.affected} me too`, `${e.wouldPay} would pay`].filter(Boolean).join(' · ')}</small></span>
                </Link>
                <button type="button" className="e-ibtn" aria-label={`Delete ${p.title}`} onClick={() => remove(p.id)}><Icon name="trash" size={20} /></button>
              </li>
            );
          })}
        </ul>
      )}
    </ProShell>
  );
}
