'use client';
import { useState } from 'react';
import { saveMyProfile } from '@/contributors/data';
import { ROLES, roleLabel, type Availability, type Contributor, type RoleId } from '@/contributors/types';
import { verificationSteps, type Review } from '@/contributors/work';
import { useMe } from '@/contrib/hooks';
import { emit, useLocal } from '@/lib/bus';
import { hasPhone } from '@/lib/privacy';
import { Tick } from '@/ui/Tick';

const RKEY = 'echo:contributor:review';

function Form({ init }: { init: Contributor | null }) {
  const [name, setName] = useState(init?.name ?? '');
  const [headline, setHeadline] = useState(init?.headline ?? '');
  const [location, setLocation] = useState(init?.location ?? '');
  const [roles, setRoles] = useState<RoleId[]>(init?.roles ?? []);
  const [skills, setSkills] = useState(init?.skills.join(', ') ?? '');
  const [langs, setLangs] = useState(init?.languages.join(', ') ?? 'Kinyarwanda');
  const [about, setAbout] = useState(init?.about ?? '');
  const [av, setAv] = useState<Availability>(init?.availability ?? 'this-week');
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const ok = name.trim().length > 1 && headline.trim().length > 2 && location.trim() && roles.length > 0;
  const toggle = (r: RoleId) => { setSaved(false); setRoles((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r])); };
  const submit = () => {
    if (hasPhone(`${name} ${headline} ${about} ${skills}`)) { setErr('Please remove phone numbers. Tornship never shows them.'); return; }
    const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8);
    saveMyProfile({ id: 'me', name: name.trim().slice(0, 60), headline: headline.trim().slice(0, 80), location: location.trim().slice(0, 40), roles, skills: list(skills), languages: list(langs), availability: av, about: about.trim().slice(0, 200), verified: init?.verified ?? false, completed: init?.completed ?? 0, outcomes: init?.outcomes ?? 0 });
    setSaved(true);
  };
  const f = (set: (v: string) => void) => (e: { target: { value: string } }) => { set(e.target.value); setSaved(false); setErr(''); };
  return (
    <div className="c-panel c-form">
      <div><h2>{init ? 'Your profile' : 'Create your profile'}</h2><p className="c-muted">This is what solvers see. Your CV and documents are never shown.</p></div>
      <label className="c-lab">Full name<input className="c-in" value={name} onChange={f(setName)} maxLength={60} /></label>
      <label className="c-lab">What do you do?<input className="c-in" value={headline} onChange={f(setHeadline)} maxLength={80} placeholder="Final-year student, designer, farmer..." /></label>
      <label className="c-lab">Where are you?<input className="c-in" value={location} onChange={f(setLocation)} maxLength={40} placeholder="Huye" /></label>
      <div className="c-lab">Roles you can take<div className="c-seg">{ROLES.map((r) => <button key={r.id} type="button" className="c-tog" aria-pressed={roles.includes(r.id)} onClick={() => toggle(r.id)}>{r.label}</button>)}</div></div>
      <label className="c-lab">Skills (comma separated)<input className="c-in" value={skills} onChange={f(setSkills)} /></label>
      <label className="c-lab">Languages<input className="c-in" value={langs} onChange={f(setLangs)} /></label>
      <label className="c-lab">About you<textarea className="c-in" value={about} onChange={f(setAbout)} maxLength={200} /></label>
      <div className="c-lab">Availability<div className="c-seg">{([['now', 'Now'], ['this-week', 'This week'], ['later', 'Later']] as const).map(([k, l]) => <button key={k} type="button" className="c-tog" aria-pressed={av === k} onClick={() => { setAv(k); setSaved(false); }}>{l}</button>)}</div></div>
      {err && <p className="c-err">{err}</p>}
      <button className="c-btn pri" disabled={!ok} onClick={submit}>{saved ? 'Saved' : init ? 'Save changes' : 'Create profile'}</button>
    </div>
  );
}

export default function Profile() {
  const me = useMe();
  const review = useLocal<Review>(() => (localStorage.getItem(RKEY) === 'requested' ? 'requested' : 'none'), 'none');
  const steps = verificationSteps(me, review);
  const request = () => { try { localStorage.setItem(RKEY, 'requested'); } catch { /* ignore */ } emit(); };
  return (
    <div className="c-two">
      <Form key={me ? 'has' : 'none'} init={me} />
      <div style={{ display: 'grid', gap: 16 }}>
        {me && (
          <div className="c-panel">
            <div className="c-profile">
              <span className="c-av" aria-hidden="true">{me.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase()}</span>
              <div><h3>{me.name}{me.verified && <Tick size={20} />}</h3><div className="c-muted">{me.headline} · {me.location}</div></div>
            </div>
            <div className="c-chips">{me.roles.map((r) => <span key={r} className="c-chip pri">{roleLabel(r)}</span>)}</div>
          </div>
        )}
        <div className="c-panel">
          <h2 style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Get your blue tick <Tick size={22} /></h2>
          <p className="c-muted">The tick means a person at Tornship checked your documents against your profile. You cannot set it yourself.</p>
          <ol className="c-steps">{steps.map((s, i) => <li key={s.label} className={s.done ? 'on' : ''}><i>{s.done ? '✓' : i + 1}</i>{s.label}</li>)}</ol>
          {me && !me.verified && <button className="c-btn pri" style={{ marginTop: 18 }} disabled={review === 'requested'} onClick={request}>{review === 'requested' ? 'Review requested' : 'Request review'}</button>}
          <div className="c-note" style={{ marginTop: 14 }}>Uploading documents arrives with accounts. Today this records your request on this device only, and nobody reviews it yet.</div>
        </div>
      </div>
    </div>
  );
}
