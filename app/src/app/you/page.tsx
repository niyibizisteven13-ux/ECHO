'use client';
import Link from 'next/link';
import { useState } from 'react';
import { loadMyProfile } from '@/contributors/data';
import { emit, useLocal } from '@/lib/bus';
import { loadMe, loadMine } from '@/lib/problems';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { useActive, useProblems } from '@/ui/hooks';
import { Tile } from '@/ui/Tile';

/** You: a profile like TikTok. Counts on top, your reports as a grid, settings behind one icon. */
export default function You() {
  const mine = useLocal(() => loadMine(), []);
  const active = useActive();
  const posts = useProblems();
  const profile = useLocal(() => loadMyProfile(), null);
  const metoo = useLocal(() => posts.filter((p) => loadMe(p.id).experienced || loadMe(p.id).answers).length, 0, [posts]);
  const saved = useLocal(() => posts.filter((p) => loadMe(p.id).saved), [] as typeof posts, [posts]);
  const [tab, setTab] = useState<'mine' | 'saved'>('mine');
  const [settings, setSettings] = useState(false);
  const clear = () => {
    if (!window.confirm('Delete everything Echo saved on this phone?')) return;
    Object.keys(localStorage).filter((k) => k.startsWith('echo:')).forEach((k) => localStorage.removeItem(k));
    emit(); setSettings(false);
  };
  const list = tab === 'mine' ? mine : saved;
  return (
    <>
      <div className="y-head">
        <button type="button" className="e-ibtn y-set" aria-label="Privacy and settings" onClick={() => setSettings(true)}><Icon name="shield" size={20} /></button>
        <span className="y-av" aria-hidden="true">{profile ? profile.name.slice(0, 1).toUpperCase() : '🙂'}</span>
        <h1 className="y-name">{profile?.name ?? 'You'}</h1>
        <div className="y-stats">
          <div><b>{mine.length}</b><span>Posts</span></div>
          <div><b>{active.length}</b><span>Solving</span></div>
          <div><b>{metoo}</b><span>Me too</span></div>
        </div>
        {!profile && <Link href="/contributors" className="e-btn sm">🙌 Be a helper</Link>}
      </div>
      <div className="y-tabs" role="group" aria-label="Show">
        <button type="button" aria-pressed={tab === 'mine'} aria-label="My posts" onClick={() => setTab('mine')}><Icon name="evidence" size={22} /></button>
        <button type="button" aria-pressed={tab === 'saved'} aria-label="Saved" onClick={() => setTab('saved')}><Icon name="bookmark" size={22} /></button>
      </div>
      {list.length ? <div className="g-grid">{list.map((p) => <Tile key={p.id} p={p} />)}</div> : (
        <div className="s-empty"><span aria-hidden="true">{tab === 'mine' ? '📣' : '🔖'}</span><b>{tab === 'mine' ? 'No posts yet' : 'Nothing saved'}</b>
          {tab === 'mine' && <Link href="/new" className="e-btn pri"><Icon name="plus" size={18} />Post a problem</Link>}</div>
      )}
      {settings && (
        <Sheet title="Privacy" onClose={() => setSettings(false)}>
          <ul className="p-rows">
            <li><span aria-hidden="true">📵</span><small>Phone</small><b>Never stored</b></li>
            <li><span aria-hidden="true">📱</span><small>Data</small><b>On this phone only</b></li>
          </ul>
          <button className="e-btn wide" style={{ marginTop: 14 }} onClick={clear}>🗑️ Delete my data</button>
        </Sheet>
      )}
    </>
  );
}
