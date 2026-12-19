'use client';
import { useState } from 'react';
import { saveMyProfile } from '@/contributors/data';
import { ROLES, type Availability, type Contributor, type RoleId } from '@/contributors/types';
import { hasPhone } from '@/lib/privacy';
import { ContributorCard } from '@/ui/ContributorCard';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { useContributors } from '@/ui/hooks';

function Join({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [roles, setRoles] = useState<RoleId[]>([]);
  const [skills, setSkills] = useState('');
  const [about, setAbout] = useState('');
  const [av, setAv] = useState<Availability>('this-week');
  const [err, setErr] = useState('');
  const toggle = (r: RoleId) => setRoles((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]));
  const ok = name.trim().length > 1 && headline.trim().length > 2 && location.trim() && roles.length > 0;
  const submit = () => {
    if (hasPhone(`${name} ${headline} ${about} ${skills}`)) { setErr('Please remove phone numbers. Echo never shows them.'); return; }
    const c: Contributor = { id: 'me', name: name.trim().slice(0, 60), headline: headline.trim().slice(0, 80), location: location.trim().slice(0, 40), roles, skills: skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8), languages: ['Kinyarwanda'], availability: av, about: about.trim().slice(0, 200), verified: false, completed: 0, outcomes: 0 };
    saveMyProfile(c);
    onClose();
  };
  return (
    <Sheet title="Become a contributor" sub="Help solvers with the skills you have." onClose={onClose}>
      <div className="e-f" style={{ padding: 0 }}>
        <label className="e-fl">Name<input className="e-in" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label>
        <label className="e-fl">What do you do?<input className="e-in" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={80} placeholder="Final-year student, designer, farmer..." /></label>
        <label className="e-fl">Where are you?<input className="e-in" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={40} placeholder="Huye" /></label>
        <div className="e-fl">Roles you can take<div className="e-seg">{ROLES.map((r) => <button key={r.id} type="button" className={'e-btn sm' + (roles.includes(r.id) ? ' on' : '')} aria-pressed={roles.includes(r.id)} onClick={() => toggle(r.id)}>{r.label}</button>)}</div></div>
        <label className="e-fl">Skills (comma separated)<input className="e-in" value={skills} onChange={(e) => setSkills(e.target.value)} /></label>
        <label className="e-fl">About you<textarea className="e-in" value={about} onChange={(e) => { setAbout(e.target.value); setErr(''); }} maxLength={200} /></label>
        <div className="e-fl">Availability<div className="e-seg">{([['now', 'Now'], ['this-week', 'This week'], ['later', 'Later']] as const).map(([k, l]) => <button key={k} type="button" className={'e-btn sm' + (av === k ? ' on' : '')} onClick={() => setAv(k)}>{l}</button>)}</div></div>
        <div className="e-banner">Your CV and documents are never shown publicly. A person at Echo reviews them before you get the Verified badge. Assignments are unpaid for now.</div>
        {err && <p className="e-err">{err}</p>}
        <button className="e-btn pri wide" disabled={!ok} onClick={submit}>Create my profile</button>
      </div>
    </Sheet>
  );
}

export default function Contributors() {
  const list = useContributors();
  const [role, setRole] = useState<RoleId | 'all'>('all');
  const [join, setJoin] = useState(false);
  const shown = list.filter((c) => role === 'all' || c.roles.includes(role));
  return (
    <>
      <div className="e-pad" style={{ paddingBottom: 0, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
        <div><h1 className="e-h1">Contributors</h1><p className="e-p" style={{ marginTop: 6 }}>Students, graduates and professionals who help solvers.</p></div>
        <button className="e-btn pri sm" onClick={() => setJoin(true)}><Icon name="plus" size={16} />Join</button>
      </div>
      <div className="e-chips">
        <button className="e-chip" aria-pressed={role === 'all'} onClick={() => setRole('all')}>All</button>
        {ROLES.map((r) => <button key={r.id} className="e-chip" aria-pressed={role === r.id} onClick={() => setRole(r.id)}>{r.label}</button>)}
      </div>
      {shown.length ? shown.map((c) => <ContributorCard key={c.id} c={c} />) : <div className="e-empty"><b>Nobody yet</b>Be the first to join as this role.</div>}
      {join && <Join onClose={() => setJoin(false)} />}
    </>
  );
}
