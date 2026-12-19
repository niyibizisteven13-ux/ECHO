'use client';
import Link from 'next/link';
import { loadMyProfile } from '@/contributors/data';
import { emit, useLocal } from '@/lib/bus';
import { Icon } from '@/ui/Icon';
import { ContributorCard } from '@/ui/ContributorCard';
import { PostCard } from '@/ui/PostCard';
import { useActive, useProblems } from '@/ui/hooks';
import { loadMe, loadMine } from '@/lib/problems';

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
      <div className="e-pad" style={{ paddingBottom: 0 }}><h1 className="e-h1">You</h1></div>
      <div className="e-stat">
        <div><b>{active.length}</b><span>projects</span></div>
        <div><b>{mine.length}</b><span>reports</span></div>
        <div><b>{confirmed}</b><span>me too</span></div>
      </div>
      <div className="e-sec"><span className="e-h2">Helper profile</span></div>
      {profile ? <ContributorCard c={profile} /> : <div className="e-empty"><b>Not a helper yet</b><div style={{ marginTop: 14 }}><Link href="/contributors" className="e-btn pri sm"><Icon name="users" size={18} />Join</Link></div></div>}
      <div className="e-sec"><span className="e-h2">My reports</span></div>
      {mine.length ? mine.map((p) => <PostCard key={p.id} p={p} />) : <div className="e-empty"><b>No reports yet</b><Link href="/new" className="e-btn sm" style={{ marginTop: 10 }}><Icon name="plus" size={18} />Report</Link></div>}
      {saved.length > 0 && <><div className="e-sec"><span className="e-h2">Saved</span></div>{saved.map((p) => <PostCard key={p.id} p={p} />)}</>}
      <div className="e-sec"><span className="e-h2">Privacy</span></div>
      <div className="e-card">
        <p className="e-p" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="shield" size={20} />No phone numbers. Your data stays on this phone.</p>
        <button className="e-btn sm" style={{ marginTop: 12 }} onClick={clear}><Icon name="close" size={18} />Delete my data</button>
      </div>
    </>
  );
}
