'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ROLES, roleLabel, type RoleId } from '@/contributors/types';
import { boardFor, stats } from '@/contributors/work';
import { AssignmentCard } from '@/contrib/AssignmentCard';
import { cp } from '@/contrib/CShell';
import { useMe, useWork } from '@/contrib/hooks';

export default function FindWork() {
  const { items, problems } = useWork();
  const me = useMe();
  const [roles, setRoles] = useState<RoleId[]>([]);
  const [mineOnly, setMineOnly] = useState(true);
  const board = boardFor(items, mineOnly ? me : null).filter((w) => !roles.length || roles.includes(w.a.role));
  const s = stats(items);
  const toggle = (r: RoleId) => setRoles((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]));
  return (
    <>
      <section className="c-hero">
        <h1>Use your skills on problems that are real.</h1>
        <p>Every assignment comes from a solver whose problem was confirmed by affected people. Do the work, build a record of outcomes, earn a blue tick.</p>
        <div className="c-stats">
          <div><b>{boardFor(items, null).length}</b><span>open assignments</span></div>
          <div><b>{s.done}</b><span>you completed</span></div>
          <div><b>{s.hours}h</b><span>you contributed</span></div>
        </div>
        <div className="deco" aria-hidden="true">
          <div className="a"><i>1</i><span>Five interviews<small>Huye · 6 hours · 1 revision</small></span></div>
          <div className="b"><i>2</i><span>Name and look<small>Designer · 5 days</small></span></div>
          <div className="c"><i>3</i><span>Accepted by the solver<small>Counts toward your tick</small></span></div>
        </div>
        {!me && <Link href={cp('/profile')} className="c-btn white">Create your profile</Link>}
      </section>
      <div className="c-grid">
        <aside className="c-side" aria-label="Filters">
          <h3>Role</h3>
          {ROLES.map((r) => <label key={r.id} className="c-opt"><input type="checkbox" checked={roles.includes(r.id)} onChange={() => toggle(r.id)} />{roleLabel(r.id)}</label>)}
          {me && <><h3 style={{ marginTop: 16 }}>Match</h3><label className="c-opt"><input type="checkbox" checked={mineOnly} onChange={() => setMineOnly(!mineOnly)} />Only my roles</label></>}
        </aside>
        <section className="c-list" aria-label="Open assignments">
          <p className="c-muted">Assignments are unpaid for now. Paid ones arrive once a funder and a licensed payment provider are in place, and you will always see the amount before you begin.</p>
          {board.length ? board.map((w) => <AssignmentCard key={w.a.id} w={w} problems={problems} hasProfile={!!me} />) : <div className="c-empty"><b>Nothing matches</b>Try another role or switch off the roles filter.</div>}
        </section>
      </div>
    </>
  );
}
