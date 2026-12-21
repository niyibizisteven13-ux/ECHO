'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { answerAppeal, decideReports, findPeople, loadAdmin, removePro, verifyRequest, type AdminState, type Person } from '@/admin/api';
import { REASONS } from '@/lib/safety';
import { Icon } from '@/ui/Icon';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Kigali' });
const why = (id: string) => REASONS.find((r) => r.id === id)?.label ?? id;

/**
 * Admin: the numbers, then the work waiting for a decision (reports, appeals, verification), then people.
 * Only an account whose confirmed email is in the server's ADMIN_EMAILS becomes an admin; the database checks every step.
 */
export default function Admin() {
  const [s, setS] = useState<AdminState | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const load = useCallback(() => { void loadAdmin().then(setS); }, []);
  useEffect(load, [load]);
  const act = async (key: string, run: () => Promise<string | null>) => {
    setBusy(key); setErr('');
    const e = await run();
    setBusy('');
    if (e) setErr(e); else load();
  };

  if (!s) return <div className="ad" aria-busy="true"><p className="px-eyebrow">Admin</p></div>;
  if (s.kind !== 'yes') {
    const [title, text] = {
      off: ['Connect the database', 'Admin works on Tornship’s online database. Add the Supabase keys and ADMIN_EMAILS on the server, then sign in with that email.'],
      signin: ['Sign in first', 'Sign in with the email code. Only emails the server lists become admins.'],
      no: ['Not an admin', 'This account is not on the server’s admin list.'],
      error: ['Something went wrong', s.kind === 'error' ? s.message : ''],
    }[s.kind];
    return (
      <div className="ad ad-gate">
        <span className="st-mark" aria-hidden="true"><Icon name="shield" size={30} /></span>
        <h1 className="px-h">{title}</h1>
        <p className="px-sub">{text}</p>
        {s.kind === 'signin' && <Link href="/login" className="px-claim">Sign in</Link>}
        {s.kind === 'error' && <button type="button" className="px-claim" onClick={load}>Try again</button>}
      </div>
    );
  }

  const n = s.stats;
  const waiting = s.queue.length + s.appeals.length + s.verify.length;
  return (
    <div className="ad">
      <p className="px-eyebrow">Admin</p>
      <h1 className="px-h">{waiting ? `${waiting} waiting` : 'All clear'}</h1>
      <dl className="ad-nums">
        {([['People', n.people], ['New this week', n.new_week], ['Pros', n.pros], ['Posts', n.posts], ['Hidden', n.hidden], ['Open reports', n.reports]] as const).map(([k, v]) => (
          <div key={k}><dd>{v}</dd><dt>{k}</dt></div>
        ))}
      </dl>
      {err && <p className="c-err" role="alert">{err}</p>}

      <section aria-labelledby="ad-r">
        <h2 id="ad-r" className="px-label">Reports</h2>
        {s.queue.length === 0 ? <p className="ad-none">No open reports.</p> : (
          <ul className="ad-list">
            {s.queue.map((q) => (
              <li key={q.target_id}>
                <div className="ad-what"><b>{q.title ?? `${q.kind} ${q.target_id.slice(0, 8)}`}</b>
                  <small>{q.reporters} {q.reporters === 1 ? 'person' : 'people'} · {q.reasons.map(why).join(', ')} · since {day(q.first_at)}</small></div>
                <div className="ad-do">
                  <button type="button" className="e-btn sm" disabled={!!busy} onClick={() => act('r' + q.target_id, () => decideReports(q.target_id, false))}>Bring back</button>
                  <button type="button" className="e-btn sm pri" disabled={!!busy} onClick={() => act('r' + q.target_id, () => decideReports(q.target_id, true))}>Keep hidden</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ad-a">
        <h2 id="ad-a" className="px-label">Appeals</h2>
        {s.appeals.length === 0 ? <p className="ad-none">No appeals.</p> : (
          <ul className="ad-list">
            {s.appeals.map((a) => (
              <li key={a.id}>
                <div className="ad-what"><b>{a.note || 'No note'}</b><small>{day(a.created_at)}</small></div>
                <div className="ad-do">
                  <button type="button" className="e-btn sm" disabled={!!busy} onClick={() => act('a' + a.id, () => answerAppeal(a.id, false))}>Refuse</button>
                  <button type="button" className="e-btn sm pri" disabled={!!busy} onClick={() => act('a' + a.id, () => answerAppeal(a.id, true))}>Accept</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ad-v">
        <h2 id="ad-v" className="px-label">Verify</h2>
        {s.verify.length === 0 ? <p className="ad-none">No requests.</p> : (
          <ul className="ad-list">
            {s.verify.map((v) => (
              <li key={v.id}>
                <div className="ad-what"><b>{v.who}</b>
                  <small>{v.role} · {day(v.created_at)}{v.note ? ` · ${v.note}` : ''}</small>
                  {v.evidence_url?.startsWith('https://') && <a className="ad-link" href={v.evidence_url} target="_blank" rel="noopener noreferrer">Evidence</a>}
                </div>
                <div className="ad-do">
                  <button type="button" className="e-btn sm" disabled={!!busy} onClick={() => act('v' + v.id, () => verifyRequest(v.id, false))}>Reject</button>
                  <button type="button" className="e-btn sm pri" disabled={!!busy} onClick={() => act('v' + v.id, () => verifyRequest(v.id, true))}>Verify</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <People busy={!!busy} onRemove={(id) => act('p' + id, () => removePro(id))} />
    </div>
  );
}

function People({ busy, onRemove }: { busy: boolean; onRemove: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<Person[]>([]);
  const search = (e: React.FormEvent) => { e.preventDefault(); void findPeople(q).then(setList); };
  return (
    <section aria-labelledby="ad-p">
      <h2 id="ad-p" className="px-label">People</h2>
      <form className="ad-find" onSubmit={search} role="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name" aria-label="Find a person by name" maxLength={40} />
        <button type="submit" className="e-btn sm" disabled={q.trim().length < 2}><Icon name="search" size={18} />Find</button>
      </form>
      {list.length > 0 && (
        <ul className="ad-list">
          {list.map((p) => (
            <li key={p.id}>
              <div className="ad-what"><b>{p.display_name || 'No name'}</b><small>{[p.role, p.pro_since ? 'Pro' : '', p.verified ? 'verified' : ''].filter(Boolean).join(' · ')}</small></div>
              {p.pro_since && p.role !== 'admin' && <div className="ad-do"><button type="button" className="e-btn sm" disabled={busy} onClick={() => onRemove(p.id)}>Remove Pro</button></div>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
