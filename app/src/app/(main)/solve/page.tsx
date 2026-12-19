'use client';
import Link from 'next/link';
import { ladder } from '@/evidence/score';
import { emptyEvidence } from '@/evidence/types';
import { evidenceFor, loadMe, solutionFor } from '@/lib/problems';
import { useLocal } from '@/lib/bus';
import { loadTeam } from '@/contributors/data';
import { progressOf } from '@/contributors/plan';
import { Icon } from '@/ui/Icon';
import { useActive, useProblems } from '@/ui/hooks';

export default function SolveTab() {
  const active = useActive();
  const posts = useProblems();
  const mode = useLocal(() => process.env.NEXT_PUBLIC_AUTOPILOT === 'live', false);
  return (
    <>
      <div className="e-pad" style={{ paddingBottom: 0 }}>
        <h1 className="e-h1">Solve</h1>
        <p className="e-p" style={{ marginTop: 6 }}>Your projects. Echo does the work and asks you only for the one thing that needs you.</p>
      </div>
      <div className="e-banner ac" role="note"><b>Autopilot: {mode ? 'live' : 'practice mode'}.</b> {mode ? 'Echo sends reminders on the channels you opted into.' : 'Echo shows what it would send. Nothing is sent until WhatsApp and email are connected.'}</div>
      {active.length === 0 ? (
        <div className="e-empty"><b>No project yet</b>Open a problem and tap Solve this.<div style={{ marginTop: 14 }}><Link href="/discover" className="e-btn pri sm">Find an opportunity</Link></div></div>
      ) : active.map((a) => {
        const p = posts.find((x) => x.id === a.id);
        const team = loadTeam(a.id);
        const e = p ? evidenceFor(p, loadMe(p.id)) : emptyEvidence();
        const l = ladder(e, solutionFor(a.id));
        const done = l.filter((r) => r.done).length;
        return (
          <Link key={a.id} href={team?.mode === 'team' && !a.state ? '/team/' + a.id : '/solve/' + a.id} className="e-proj">
            <div className="t">
              <span className="e-ring" style={{ ['--p' as string]: a.pct }} data-p={a.pct + '%'} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3>{a.title}</h3>
                <small className="e-p" style={{ fontSize: 13 }}>{done} of {l.length} steps proven{team?.mode === 'team' ? ` · Team ${progressOf(team)}%` : ''}</small>
              </div>
              <Icon name="chev" size={20} />
            </div>
            <p className="ask">{a.ask.text}</p>
            <span className="e-btn pri sm" style={{ marginTop: 12 }}>{a.ask.cta}</span>
          </Link>
        );
      })}
    </>
  );
}
