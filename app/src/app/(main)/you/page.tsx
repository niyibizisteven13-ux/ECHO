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
import { Impact } from '@/ui/Impact';
import { Verified } from '@/ui/Verified';
import { loadHelp } from '@/help/store';
import { loadContact, maskContact } from '@/lib/contact';
import type { HelpRequest } from '@/help/flow';
import { loadPro, localStats } from '@/pro/earn';
import { AUTOPLAY_LABEL, loadAutoplay, nextAutoplay, saveAutoplay, type AutoplayPref } from '@/lib/autoplay';
import { progress } from '@/pro/standard';

const CONTRIBUTOR_URL = process.env.NEXT_PUBLIC_CONTRIBUTOR_URL ?? '/c';

/** You: a profile like Instagram. Name and menu on top, photo with counts, bio, Edit profile, then posts as a grid. */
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
  const pro = useLocal(loadPro, null);
  const autoplay = useLocal(loadAutoplay, 'auto' as AutoplayPref);
  const proPct = useLocal(() => Math.round(progress(localStats(account)) * 100), 0, [account]);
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
  const name = account?.name ?? profile?.name;
  const initials = name ? name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() : '';
  return (
    <>
      <header className="y-top">
        <h1 className="y-handle">{name ?? 'Profile'}{profile?.verified && <Verified size={18} label="Verified helper" />}</h1>
        <button type="button" className="y-menu" aria-label="Settings and privacy" onClick={() => setSettings(true)}><Icon name="menu" size={26} /></button>
      </header>
      <section className="y-head" aria-label="Profile">
        <div className="y-row">
          <span className="y-av" aria-hidden="true">{initials || <Icon name="user" size={40} />}</span>
          <dl className="y-stats">
            <div><dd>{mine.length}</dd><dt>Posts</dt></div>
            <div><dd>{active.length}</dd><dt>Solving</dt></div>
            <div><dd>{metoo}</dd><dt>Me too</dt></div>
          </dl>
        </div>
        <div className="y-about">
          {name && <p className="y-name">{name}</p>}
          {account && account.roles.length > 0 && (
            <p className="y-roles">
              {account.roles.map((r) => <span key={r} className="y-role"><Glyph e={roleInfo(r).icon} size={14} />{roleInfo(r).label}</span>)}
              {account.org && <span className="y-role">{account.org} · not verified</span>}
            </p>
          )}
          {account?.bio ? <p className="y-bio">{account.bio}</p> : !account && <p className="y-bio muted">Post problems, say me too, and solve them.</p>}
        </div>
        {(canLogin || !account) && (
          <div className="y-btns">
            {canLogin && <Link href="/login" className="y-btn pri"><Icon name="mail" size={18} />Sign in</Link>}
            {!account && !session.userId && <Link href="/join" className={'y-btn' + (canLogin ? '' : ' pri')}>{canLogin ? 'Use on this phone' : 'Create account'}</Link>}
            {!account && session.userId && <Link href="/join" className="y-btn pri">Set up profile</Link>}
          </div>
        )}
        {account && (
          <div className="y-btns">
            <button type="button" className="y-btn" onClick={() => setEdit(true)}>Edit profile</button>
            {tools.has('story') && <button type="button" className="y-btn" onClick={exportCsv}><Icon name="download" size={18} />Data</button>}
            {account.roles.includes('helper') && !profile && <Link href="/contributors" className="y-btn"><Icon name="hand" size={18} />Skills</Link>}
          </div>
        )}
        {account && (
          <Link href="/pro" className="y-pro">
            <b>Professional dashboard</b>
            {pro ? <span className="px-mark">PRO</span> : <Icon name="chev" size={18} />}
            <small>{pro ? 'Your tools and paid help' : `Pro is earned · ${proPct}% there`}</small>
            {!pro && <span className="px-line" aria-hidden="true"><i style={{ width: `${proPct}%` }} /></span>}
          </Link>
        )}
        {(profile || asked.length > 0) && (
          <div className="y-btns">
            {profile && <Link href="/contributors/desk" className="y-btn"><Icon name="handshake" size={18} />Helper desk</Link>}
            {profile && <a href={CONTRIBUTOR_URL} className="y-btn"><Icon name="users" size={18} />Contributor app</a>}
            {asked.slice(0, 3).map((h) => <Link key={h.id} href={'/help/' + h.id} className="y-btn"><Icon name="money" size={18} />{h.helperName}</Link>)}
          </div>
        )}
      </section>
      <Impact />
      <div className="y-tabs" role="group" aria-label="Show">
        <button type="button" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}><Icon name="grid" size={20} />Posts</button>
        <button type="button" aria-pressed={tab === 'saved'} onClick={() => setTab('saved')}><Icon name="bookmark" size={20} />Saved</button>
      </div>
      {list.length ? <div className="g-grid y-grid">{list.map((p) => <Tile key={p.id} p={p} />)}</div> : (
        <div className="s-empty y-empty"><span className="y-ring" aria-hidden="true"><Icon name={tab === 'mine' ? 'camera' : 'bookmark'} size={36} /></span>
          <b>{tab === 'mine' ? 'Share a problem' : 'Nothing saved yet'}</b>
          <p>{tab === 'mine' ? 'Your posts show here.' : 'Tap the bookmark on a post to keep it here.'}</p>
          {tab === 'mine' && <Link href="/new" className="y-link">Post your first problem</Link>}</div>
      )}
      {edit && account && <ProfileSheet account={account} onClose={() => setEdit(false)} />}
      {settings && (
        <Sheet title="Settings and privacy" onClose={() => setSettings(false)}>
          <ul className="p-rows">
            <li><span aria-hidden="true"><Icon name="chat" size={20} /></span><small>Replies</small><b>{contact ? maskContact(contact) : 'Not set'}</b><Link href="/join?reach" className="e-btn sm">{contact ? 'Change' : 'Add'}</Link></li>
            <li><span aria-hidden="true"><Glyph e="📵" /></span><small>Phone</small><b>Hidden from everyone</b></li>
            <li><span aria-hidden="true"><Icon name="play" size={20} /></span><small>Autoplay videos</small><b>{AUTOPLAY_LABEL[autoplay]}</b><button type="button" className="e-btn sm" onClick={() => saveAutoplay(nextAutoplay(autoplay))}>Change</button></li>
            <li><span aria-hidden="true"><Glyph e="📱" /></span><small>Data</small><b>{session.userId ? 'Profile saved to your account' : 'On this phone only'}</b></li>
            {session.email && <li><span aria-hidden="true"><Icon name="mail" size={20} /></span><small>Signed in</small><b>{maskEmail(session.email)}</b></li>}
          </ul>
          <button type="button" className="e-btn wide y-keys" onClick={() => { setSettings(false); window.setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' })), 0); }}><Icon name="grid" size={18} />Keyboard shortcuts</button>
          <Link href="/rules" className="rp-rules">Community rules</Link>
          {(account || session.userId) && <button className="e-btn wide" style={{ marginTop: 14 }} onClick={() => { void signOut(); setSettings(false); }}><Icon name="logout" size={18} />Sign out</button>}
          <button className="e-btn wide" style={{ marginTop: 14 }} onClick={clear}><Icon name="trash" size={18} />Delete my data</button>
        </Sheet>
      )}
    </>
  );
}
