'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { allContributors, loadTeam, saveTeam } from '@/contributors/data';
import { approve, invite, match, progressOf, totalHours } from '@/contributors/plan';
import { roleLabel, ROLES, type RoleId } from '@/contributors/types';
import { findProblem } from '@/lib/problems';
import { useLocal } from '@/lib/bus';
import { OasisMark } from '@/solve/OasisMark';
import { Verified } from '@/ui/Verified';
import { useState } from 'react';
import { ContributorCard } from '@/ui/ContributorCard';
import { Sheet } from '@/ui/Sheet';
import { Icon } from '@/ui/Icon';
import { Empty, TopBar } from '@/ui/TopBar';
import { useContributors } from '@/ui/useCommunity';
import type { StoredProblem } from '@/lib/problems';

function Browse({ area, onClose }: { area?: string; onClose: () => void }) {
  const people = useContributors();
  const [role, setRole] = useState<RoleId | 'all'>('all');
  const list = (role === 'all' ? people : people.filter((c) => c.roles.includes(role)));
  return (
    <Sheet title="Contributors" sub={area ? `Sorted for ${area} first.` : undefined} onClose={onClose}>
      <div className="e-seg" style={{ marginBottom: 6 }}>
        <button className={'e-btn sm' + (role === 'all' ? ' on' : '')} onClick={() => setRole('all')}>All</button>
        {ROLES.map((r) => <button key={r.id} className={'e-btn sm' + (role === r.id ? ' on' : '')} onClick={() => setRole(r.id)}>{r.label}</button>)}
      </div>
      <div style={{ margin: '0 -16px' }}>{[...list].sort((a, b) => Number(!!area && b.location.includes(area)) - Number(!!area && a.location.includes(area)) || Number(b.verified) - Number(a.verified)).map((c) => <ContributorCard key={c.id} c={c} />)}</div>
    </Sheet>
  );
}

export default function TeamPage() {
  const { id } = useParams<{ id: string }>();
  const p = useLocal(() => findProblem(id) ?? null, undefined as StoredProblem | null | undefined, [id]);
  const team = useLocal(() => loadTeam(id), undefined, [id]);
  const people = useContributors();
  const [browse, setBrowse] = useState(false);
  if (p === undefined || team === undefined) return <><TopBar title="Team plan" /><div className="e-pad"><div className="e-skel" style={{ height: 200 }} /></div></>;
  if (!p || !team) return <><TopBar title="Team plan" /><Empty icon="users" title="No team plan yet" text="Open a problem and tap Solve to build one."><Link href="/discover" className="y-link">Find a problem</Link></Empty></>;
  const hours = totalHours(team);
  return (
    <>
      <TopBar title="Team plan" home={'/post/' + id} />
      <div className="e-pad" style={{ paddingBottom: 0 }}>
        <span className="e-pill ac"><OasisMark size={14} />Oasis proposes</span>
        <h1 className="e-h1" style={{ marginTop: 10 }}>Your team plan</h1>
        <p className="e-p" style={{ marginTop: 6 }}>{p.title}</p>
      </div>
      <div className="e-stat">
        <div><b>{team.assignments.length}</b><span>assignments</span></div>
        <div><b>{hours}h</b><span>of help needed</span></div>
        <div><b>{team.weeks}w</b><span>to finish</span></div>
      </div>
      <div className="e-banner"><b>Unpaid for now.</b> Contributors volunteer. Paid assignments start once a funder and a licensed payment provider are in place, and you will see the amount before anyone begins.</div>
      {!team.approved && <div className="e-banner ac">Read the plan, then approve it. No invitation is saved before you do.</div>}
      {team.assignments.map((a) => {
        const best = match(a.role, p.area, people).slice(0, 3);
        const who = allContributors().find((c) => c.id === a.contributorId) ?? (a.contributorId === 'me' ? { name: 'You (as contributor)' } : undefined);
        return (
          <section key={a.id} className="e-as">
            <header><div><span className="e-pill">{roleLabel(a.role)}</span><h3 style={{ marginTop: 8 }}>{a.title}</h3></div>
              <span className={'e-pill ' + (a.status === 'invited' ? 'bl' : a.status === 'open' ? 'ac' : '')}>{a.status === 'draft' ? 'Draft' : a.status === 'open' ? 'Open' : a.status === 'invited' ? 'Invited' : a.status}</span></header>
            <p>{a.task}.</p>
            <div className="e-kv"><span><b>Deliverable</b> {a.deliverable}</span><span><b>{a.deadlineDays}</b> days</span><span><b>{a.hours}</b> hours</span><span>Revisions: <b>1</b></span></div>
            {team.approved && a.status === 'open' && (
              <div className="e-sug">
                <span className="e-h2">Suggested</span>
                {best.length ? best.map((c) => (
                  <div className="e-sugi" key={c.id}>
                    <span className="e-av" style={{ width: 36, height: 36, fontSize: 14 }}>{c.name[0]}</span>
                    <div><b>{c.name}{c.verified && <Verified />}</b><small>{c.location}</small></div>
                    <button className="e-btn sm" onClick={() => saveTeam(id, invite(team, a.id, c))}>Invite</button>
                  </div>
                )) : <p className="e-p" style={{ fontSize: 13.5 }}>Nobody with this role yet.</p>}
              </div>
            )}
            {a.status === 'accepted' && <div className="e-sug"><p className="e-p" style={{ fontSize: 13.5 }}>{who ? who.name : 'A contributor'} is working on this.</p></div>}
            {a.status === 'submitted' && (
              <div className="e-sug">
                {a.note && <p className="e-p" style={{ fontSize: 14 }}>“{a.note}”</p>}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="e-btn pri sm" onClick={() => saveTeam(id, { ...team, assignments: team.assignments.map((x) => (x.id === a.id ? { ...x, status: 'done' } : x)) })}>Accept work</button>
                  <button className="e-btn sm" onClick={() => saveTeam(id, { ...team, assignments: team.assignments.map((x) => (x.id === a.id ? { ...x, status: 'accepted' } : x)) })}>Ask for a change</button>
                </div>
              </div>
            )}
            {a.status === 'invited' && who && <div className="e-sug"><div className="e-sugi"><span className="e-av" style={{ width: 36, height: 36, fontSize: 14 }}>{who.name[0]}</span><div><b>{who.name}</b><small>Invitation saved. It is sent when contributor accounts launch.</small></div></div></div>}
          </section>
        );
      })}
      {team.mode === 'team' && team.approved && <p className="e-p" style={{ padding: '4px 16px' }}>Team progress: {progressOf(team)}%</p>}
      <div style={{ padding: '4px 16px' }}><button className="e-btn sm" onClick={() => setBrowse(true)}><Icon name="users" size={16} />Browse contributors</button></div>
      {browse && <Browse area={p.area} onClose={() => setBrowse(false)} />}
      <div className="e-sticky">
        {!team.approved ? <button className="e-btn pri wide" onClick={() => saveTeam(id, approve(team))}><Icon name="check" size={18} />Approve plan</button>
          : <Link href={'/solve/' + id} className="e-btn pri wide"><Icon name="bolt" size={18} />Start the solve path</Link>}
      </div>
    </>
  );
}
