'use client';
/* eslint-disable @next/next/no-img-element -- profile pictures are local data URLs; next/image cannot optimise them */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { loginReady } from '@/auth/client';
import { useSession } from '@/auth/session';
import { toCsv } from '@/accounts/story';
import { roleInfo, toolsOf } from '@/accounts/types';
import { loadMyProfile } from '@/contributors/data';
import { useLocal } from '@/lib/bus';
import { evidenceFor, loadMe, loadMine } from '@/lib/problems';
import { Icon } from '@/ui/Icon';
import { useAccount, useProblems } from '@/ui/hooks';
import { useActive } from '@/ui/useCommunity';
import { Tile } from '@/ui/Tile';
import { Glyph } from '@/ui/Glyph';
import { Impact } from '@/ui/Impact';
import { Verified } from '@/ui/Verified';
import { loadHelp } from '@/help/store';
import type { HelpRequest } from '@/help/flow';
import { loadPro, localStats } from '@/pro/earn';
import { progress } from '@/pro/standard';
import { loadPic } from '@/lib/profilePics';

// Edit profile opens on a tap, so its photo tools download then.
const ProfileSheet = dynamic(() => import('@/ui/ProfileSheet').then((m) => m.ProfileSheet), { ssr: false });

const CONTRIBUTOR_URL = process.env.NEXT_PUBLIC_CONTRIBUTOR_URL ?? '/c';

/** You: a profile like Instagram. Name and menu on top, photo with counts, bio, Edit profile, then posts as a grid. */
export default function You() {
  const mine = useLocal(() => loadMine(), []);
  const active = useActive();
  const posts = useProblems();
  const profile = useLocal(() => loadMyProfile(), null);
  const account = useAccount();
  const asked = useLocal(() => loadHelp().filter((h) => h.helperId !== 'me'), [] as HelpRequest[]);
  const tools = toolsOf(account);
  const session = useSession();
  const canLogin = loginReady() && session.ready && !session.userId;
  const [edit, setEdit] = useState(false);
  const pro = useLocal(loadPro, null);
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
  const photo = useLocal(() => loadPic('photo'), null);
  const cover = useLocal(() => loadPic('banner'), null);
  const list = tab === 'mine' ? mine : saved;
  const name = account?.name ?? profile?.name;
  const initials = name ? name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() : '';
  return (
    <>
      <header className="y-top">
        <h1 className="y-handle">{name ?? 'Profile'}{profile?.verified && <Verified size={18} label="Verified helper" />}</h1>
        <Link href="/settings" className="y-menu" aria-label="Settings and privacy"><Icon name="menu" size={26} /></Link>
      </header>
      {cover && <div className="y-cover"><img src={cover} alt="" /></div>}
      <section className="y-head" aria-label="Profile">
        <div className="y-row">
          <span className="y-av" aria-hidden="true">{photo ? <img src={photo} alt="" /> : (initials || <Icon name="user" size={40} />)}</span>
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
    </>
  );
}
