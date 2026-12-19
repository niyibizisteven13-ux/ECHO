'use client';
import Link from 'next/link';
import { useState } from 'react';
import { saveAccount } from '@/accounts/account';
import { toCsv } from '@/accounts/story';
import { kindInfo } from '@/accounts/types';
import { loadMyProfile } from '@/contributors/data';
import { emit, useLocal } from '@/lib/bus';
import { evidenceFor, loadMe, loadMine } from '@/lib/problems';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { useAccount, useActive, useProblems } from '@/ui/hooks';
import { Tile } from '@/ui/Tile';

/** You: a profile like TikTok. Counts on top, your reports as a grid, settings behind one icon. */
export default function You() {
  const mine = useLocal(() => loadMine(), []);
  const active = useActive();
  const posts = useProblems();
  const profile = useLocal(() => loadMyProfile(), null);
  const account = useAccount();
  const k = account ? kindInfo(account.kind) : null;
  const exportCsv = () => {
    const csv = toCsv(posts.filter((p) => !p.sample).map((p) => ({ p, e: evidenceFor(p, loadMe(p.id)) })));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'echo-problems.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };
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
        <span className="y-av" aria-hidden="true">{k ? k.emoji : profile ? profile.name.slice(0, 1).toUpperCase() : '🙂'}</span>
        <h1 className="y-name">{account?.name ?? profile?.name ?? 'You'}</h1>
        {account && k && (
          <span className={'a-badge' + (k.org ? ' warn' : '')}>{k.label}{account.org ? ` · ${account.org}` : ''}{k.org ? ' · Not verified' : ''}</span>
        )}
        <div className="y-stats">
          <div><b>{mine.length}</b><span>Posts</span></div>
          <div><b>{active.length}</b><span>Solving</span></div>
          <div><b>{metoo}</b><span>Me too</span></div>
        </div>
        {!account && <Link href="/join" className="e-btn pri">👤 Create account</Link>}
        {account && (
          <div className="a-tools">
            {k?.tool === 'story' && <button type="button" className="e-btn sm" onClick={exportCsv}>⬇️ Export data</button>}
            {(account.kind === 'helper' && !profile) && <Link href="/contributors" className="e-btn sm">🙌 Add skills</Link>}
          </div>
        )}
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
          {account && <button className="e-btn wide" style={{ marginTop: 14 }} onClick={() => { saveAccount(null); setSettings(false); }}>🚪 Sign out</button>}
          <button className="e-btn wide" style={{ marginTop: 14 }} onClick={clear}>🗑️ Delete my data</button>
        </Sheet>
      )}
    </>
  );
}
