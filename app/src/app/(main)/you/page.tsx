'use client';
import Link from 'next/link';
import { loadMyProfile } from '@/contributors/data';
import { emit, useLocal } from '@/lib/bus';
import { ContributorCard } from '@/ui/ContributorCard';
import { PostCard } from '@/ui/PostCard';
import { useActive, useProblems } from '@/ui/hooks';
import { loadMe, loadMine } from '@/lib/problems';

const CONTRIBUTOR_URL = process.env.NEXT_PUBLIC_CONTRIBUTOR_URL ?? '/c';

export default function You() {
  const mine = useLocal(() => loadMine(), []);
  const active = useActive();
  const posts = useProblems();
  const profile = useLocal(() => loadMyProfile(), null);
  const confirmed = useLocal(() => posts.filter((p) => loadMe(p.id).experienced || loadMe(p.id).answers).length, 0, [posts]);
  const saved = useLocal(() => posts.filter((p) => loadMe(p.id).saved), [] as typeof posts, [posts]);
  const clear = () => {
    if (!window.confirm('Remove everything Echo saved on this device?')) return;
    Object.keys(localStorage).filter((k) => k.startsWith('echo:')).forEach((k) => localStorage.removeItem(k));
    emit();
  };
  return (
    <>
      <div className="e-pad" style={{ paddingBottom: 0 }}><h1 className="e-h1">You</h1><p className="e-p" style={{ marginTop: 6 }}>Your projects, reports and contributions.</p></div>
      <div className="e-stat">
        <div><b>{active.length}</b><span>projects</span></div>
        <div><b>{mine.length}</b><span>reports</span></div>
        <div><b>{confirmed}</b><span>confirmations</span></div>
      </div>
      <div className="e-sec"><span className="e-h2">Contributor profile</span></div>
      {profile ? <><ContributorCard c={profile} /><div style={{ padding: '0 16px' }}><a className="e-btn sm" href={CONTRIBUTOR_URL}>Open the contributor app</a></div></> : <div className="e-empty"><b>Want to help solvers with your skills?</b>Contributors have their own app.<div style={{ marginTop: 14 }}><a href={CONTRIBUTOR_URL} className="e-btn pri sm">Open Echo Contributors</a></div></div>}
      <div className="e-sec"><span className="e-h2">My reports</span></div>
      {mine.length ? mine.map((p) => <PostCard key={p.id} p={p} />) : <div className="e-empty"><b>No reports yet</b><Link href="/new" className="e-btn sm" style={{ marginTop: 10 }}>Report a problem</Link></div>}
      {saved.length > 0 && <><div className="e-sec"><span className="e-h2">Saved</span></div>{saved.map((p) => <PostCard key={p.id} p={p} />)}</>}
      <div className="e-sec"><span className="e-h2">Privacy</span></div>
      <div className="e-card">
        <p className="e-p">Echo never stores phone numbers. Until accounts launch, everything you add stays on this device only.</p>
        <button className="e-btn sm" style={{ marginTop: 12 }} onClick={clear}>Remove my data from this device</button>
      </div>
    </>
  );
}
