'use client';
import { useState } from 'react';
import { roleLabel } from '@/contributors/types';
import { mine, updateAssignment, type WorkItem } from '@/contributors/work';
import { hasPhone } from '@/lib/privacy';
import type { StoredProblem } from '@/lib/problems';
import { Icon } from '@/ui/Icon';
import { cp } from './CShell';
import Link from 'next/link';

const ROLE_ICON = { researcher: 'compass', interviewer: 'chat', business: 'money', sector: 'flag', designer: 'spark', developer: 'bolt', marketer: 'chat', sales: 'users', accountant: 'money', supplier: 'pin' } as const;

export function AssignmentCard({ w, problems, hasProfile, compact = false }: { w: WorkItem; problems: StoredProblem[]; hasProfile: boolean; compact?: boolean }) {
  const [mode, setMode] = useState<null | 'submit' | 'change'>(null);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const p = problems.find((x) => x.id === w.postId);
  const a = w.a, isMine = mine(w);
  const set = (patch: Parameters<typeof updateAssignment>[2]) => { if (p) updateAssignment(p, a.id, patch); setMode(null); setText(''); };
  const send = (kind: 'submit' | 'change') => {
    if (hasPhone(text)) { setErr('Please remove phone numbers. Tornship never stores them.'); return; }
    set(kind === 'submit' ? { status: 'submitted', note: text.trim().slice(0, 500) } : { note: 'Change requested: ' + text.trim().slice(0, 300) });
  };
  return (
    <article className="c-card" aria-label={a.title}>
      <header>
        <span className="c-ic" aria-hidden="true"><Icon name={ROLE_ICON[a.role]} size={22} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3>{a.title}</h3>
          <div className="pj">{w.project}{w.area ? ` · ${w.area}` : ''}</div>
        </div>
        {w.sample && <span className="c-chip">Sample</span>}
      </header>
      {!compact && <p>{a.task}.</p>}
      <div className="c-chips">
        <span className="c-chip pri">{roleLabel(a.role)}</span>
        <span className="c-chip"><Icon name="clock" size={13} />{a.hours} h · {a.deadlineDays} days</span>
        <span className="c-chip">1 revision</span>
        <span className="c-chip warn">Unpaid</span>
        {isMine && a.status === 'invited' && <span className="c-chip ok">Invited you</span>}
        {a.status === 'submitted' && <span className="c-chip pri">Waiting for the solver</span>}
        {a.status === 'done' && <span className="c-chip ok"><Icon name="check" size={13} />Accepted</span>}
      </div>
      {!compact && <div className="c-note blue"><b>Deliverable:</b> {a.deliverable}</div>}
      {a.note && <div className="c-note">{a.note}</div>}

      {mode && (
        <div style={{ marginTop: 12 }}>
          <textarea className="c-in" value={text} maxLength={500} onChange={(e) => { setText(e.target.value); setErr(''); }} placeholder={mode === 'submit' ? 'What did you do? Add a link to your work.' : 'What would you change about this assignment?'} aria-label={mode === 'submit' ? 'Submission note' : 'Requested change'} />
          {err && <p className="c-err">{err}</p>}
          <div className="c-act"><button className="c-btn pri sm" disabled={text.trim().length < 3} onClick={() => send(mode)}>{mode === 'submit' ? 'Send work' : 'Send request'}</button><button className="c-btn sm ghost" onClick={() => setMode(null)}>Cancel</button></div>
        </div>
      )}

      {!mode && (
        <div className="c-act">
          {a.status === 'open' && (hasProfile
            ? <><button className="c-btn pri sm" onClick={() => set({ status: 'accepted', contributorId: 'me' })}>Accept</button><button className="c-btn sm" onClick={() => setMode('change')}>Request change</button></>
            : <Link href={cp('/profile')} className="c-btn pri sm">Create a profile to accept</Link>)}
          {a.status === 'invited' && isMine && <><button className="c-btn pri sm" onClick={() => set({ status: 'accepted' })}>Accept</button><button className="c-btn sm" onClick={() => set({ status: 'open', contributorId: undefined })}>Decline</button><button className="c-btn sm ghost" onClick={() => setMode('change')}>Request change</button></>}
          {a.status === 'accepted' && isMine && <button className="c-btn pri sm" onClick={() => setMode('submit')}>Submit work</button>}
        </div>
      )}
    </article>
  );
}
