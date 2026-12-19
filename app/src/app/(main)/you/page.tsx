'use client';
import Link from 'next/link';
import { useState } from 'react';
import { loginReady } from '@/auth/client';
import { maskEmail } from '@/auth/email';
import { signOut, useSession } from '@/auth/session';
import { toCsv } from '@/accounts/story';
import { roleInfo, toolsOf } from '@/accounts/types';
import { loadMyProfile } from '@/contributors/data';
import { emit, useLocal } from '@/lib/bus';
import { evidenceFor, loadMe, loadMine } from '@/lib/problems';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { useAccount, useActive, useProblems } from '@/ui/hooks';
import { ProfileSheet } from '@/ui/ProfileSheet';
import { Tile } from '@/ui/Tile';
import { Glyph } from '@/ui/Glyph';
import { Verified } from '@/ui/Verified';
import { loadHelp } from '@/help/store';
import { loadContact, maskContact, saveContact } from '@/lib/contact';
import type { HelpRequest } from '@/help/flow';

const CONTRIBUTOR_URL = process.env.NEXT_PUBLIC_CONTRIBUTOR_URL ?? '/c';

/** You: a profile like TikTok. Counts on top, your reports as a grid, settings behind one icon. */
export default function You() {
  const mine = useLocal(() => loadMine(), []);
  const active = useActive();
  const posts = useProblems();
  const profile = useLocal(() => loadMyProfile(), null);
  const account = useAccount();
  const asked = useLocal(() => loadHelp().filter((h) => h.helperId !== 'me'), [] as HelpRequest[]);
  const contact = useLocal(loadContact, null);
  const tools = toolsOf(account);
  const session = useSession();
  const canLogin = loginReady() && session.ready && !session.userId;
  const [edit, setEdit] = useState(false);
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
        <span className="y-av" aria-hidden="true">{(account?.name ?? profile?.name)?.slice(0, 1).toUpperCase() ?? <Icon name="user" size={44} />}</span>
        <h1 className="y-name">{account?.name ?? profile?.name ?? 'You'}{profile?.verified && <Verified size={20} label="Verified helper" />}</h1>
        {account?.bio && <p className="y-bio">{account.bio}</p>}
        {account && account.roles.length > 0 && (
          <div className="y-roles">
            {account.roles.map((r) => <span key={r} className="y-role"><Glyph e={roleInfo(r).icon} size={14} />{roleInfo(r).label}</span>)}
            {account.org && <span className="y-role">{account.org} · not verified</span>}
          </div>
        )}
        <div className="y-stats">
          <div><b>{mine.length}</b><span>Posts</span></div>
          <div><b>{active.length}</b><span>Solving</span></div>
          <div><b>{metoo}</b><span>Me too</span></div>
        </div>
        {(canLogin || !account) && (
          <div className="y-btns">
            {canLogin && <Link href="/login" className="e-btn pri"><Icon name="mail" size={18} />Sign in</Link>}
            {!account && !session.userId && <Link href="/join" className={'e-btn' + (canLogin ? '' : ' pri')}><Icon name="user" size={18} />{canLogin ? 'On this phone' : 'Create account'}</Link>}
            {!account && session.userId && <Link href="/join" className="e-btn pri"><Icon name="user" size={18} />Set up profile</Link>}
          </div>
        )}
        {account && (
          <div className="y-btns">
            <button type="button" className="e-btn sm" onClick={() => setEdit(true)}><Icon name="edit" size={18} />Edit profile</button>
            {tools.has('story') && <button type="button" className="e-btn sm" onClick={exportCsv}><Icon name="download" size={18} />Data</button>}
            {account.roles.includes('helper') && !profile && <Link href="/contributors" className="e-btn sm"><Icon name="hand" size={18} />Skills</Link>}
          </div>
        )}
        {(profile || asked.length > 0) && (
          <div className="y-btns">
            {profile && <Link href="/contributors/desk" className="e-btn sm"><Icon name="handshake" size={18} />Helper desk</Link>}
            {profile && <a href={CONTRIBUTOR_URL} className="e-btn sm"><Icon name="users" size={18} />Contributor app</a>}
            {asked.slice(0, 3).map((h) => <Link key={h.id} href={'/help/' + h.id} className="e-btn sm"><Icon name="money" size={18} />{h.helperName}</Link>)}
          </div>
        )}
      </div>
      <div className="y-tabs" role="group" aria-label="Show">
        <button type="button" aria-pressed={tab === 'mine'} aria-label="My posts" onClick={() => setTab('mine')}><Icon name="evidence" size={22} /></button>
        <button type="button" aria-pressed={tab === 'saved'} aria-label="Saved" onClick={() => setTab('saved')}><Icon name="bookmark" size={22} /></button>
      </div>
      {list.length ? <div className="g-grid">{list.map((p) => <Tile key={p.id} p={p} />)}</div> : (
        <div className="s-empty"><span aria-hidden="true"><Glyph e={tab === 'mine' ? '📣' : '🔖'} size={56} /></span><b>{tab === 'mine' ? 'No posts yet' : 'Nothing saved'}</b>
          {tab === 'mine' && <Link href="/new" className="e-btn pri"><Icon name="plus" size={18} />Post a problem</Link>}</div>
      )}
      {edit && account && <ProfileSheet account={account} onClose={() => setEdit(false)} />}
      {settings && (
        <Sheet title="Privacy" onClose={() => setSettings(false)}>
          <ul className="p-rows">
            <li><span aria-hidden="true"><Icon name="chat" size={20} /></span><small>Replies</small><b>{contact ? maskContact(contact) : 'Not set'}</b>{contact && <button type="button" className="e-btn sm" onClick={() => saveContact(null)}>Remove</button>}</li>
            <li><span aria-hidden="true"><Glyph e="📵" /></span><small>Phone</small><b>Hidden from everyone</b></li>
            <li><span aria-hidden="true"><Glyph e="📱" /></span><small>Data</small><b>{session.userId ? 'Profile saved to your account' : 'On this phone only'}</b></li>
            {session.email && <li><span aria-hidden="true"><Icon name="mail" size={20} /></span><small>Signed in</small><b>{maskEmail(session.email)}</b></li>}
          </ul>
          {(account || session.userId) && <button className="e-btn wide" style={{ marginTop: 14 }} onClick={() => { void signOut(); setSettings(false); }}><Icon name="logout" size={18} />Sign out</button>}
          <button className="e-btn wide" style={{ marginTop: 14 }} onClick={clear}><Icon name="trash" size={18} />Delete my data</button>
        </Sheet>
      )}
    </>
  );
}
