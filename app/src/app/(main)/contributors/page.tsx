'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveMyProfile } from '@/contributors/data';
import { ROLES, type Contributor, type RoleId } from '@/contributors/types';
import { hasPhone } from '@/lib/privacy';
import { Icon } from '@/ui/Icon';
import { Glyph } from '@/ui/Glyph';

const ROLE_EMOJI: Record<RoleId, string> = {
  researcher: '🔎', interviewer: '🎤', business: '📊', sector: '🌾', designer: '🎨',
  developer: '💻', marketer: '📣', sales: '🤝', accountant: '🧮', supplier: '🚚',
};
const SHORT: Record<RoleId, string> = {
  researcher: 'Research', interviewer: 'Interview', business: 'Business', sector: 'Expert', designer: 'Design',
  developer: 'Code', marketer: 'Marketing', sales: 'Sales', accountant: 'Numbers', supplier: 'Supply',
};

/** Become a helper in 3 taps: name, place, what you can do. */
export default function JoinHelper() {
  const r = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [place, setPlace] = useState('');
  const [roles, setRoles] = useState<RoleId[]>([]);
  const [err, setErr] = useState('');
  const toggle = (id: RoleId) => setRoles((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const nextText = (v: string, min: number) => {
    if (hasPhone(v)) { setErr('Remove the phone number.'); return; }
    if (v.trim().length < min) return;
    setErr(''); setStep(step + 1);
  };
  const save = () => {
    const c: Contributor = {
      id: 'me', name: name.trim().slice(0, 60), headline: roles.map((x) => SHORT[x]).join(', '), location: place.trim().slice(0, 40),
      roles, skills: [], languages: [], availability: 'this-week', about: '', verified: false, completed: 0, outcomes: 0,
    };
    saveMyProfile(c);
    r.push('/contributors/desk');
  };
  const steps = [
    { e: '🙂', t: 'Your name?', body: <input className="n-text" style={{ fontSize: 'var(--text-xl)' }} value={name} autoFocus maxLength={60} aria-label="Your name" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') nextText(name, 2); }} />, go: () => nextText(name, 2), ok: name.trim().length >= 2 },
    { e: '📍', t: 'Where?', body: <input className="n-text" style={{ fontSize: 'var(--text-xl)' }} value={place} autoFocus maxLength={40} aria-label="Where" placeholder="Huye" onChange={(e) => setPlace(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') nextText(place, 2); }} />, go: () => nextText(place, 2), ok: place.trim().length >= 2 },
    { e: '🙌', t: 'You can help with', body: (
      <div className="t-grid n3" role="group" aria-label="You can help with" style={{ width: '100%', maxWidth: 480 }}>
        {ROLES.map((x) => (
          <button key={x.id} type="button" className={'t-tile sm' + (roles.includes(x.id) ? ' on' : '')} aria-pressed={roles.includes(x.id)} onClick={() => toggle(x.id)}>
            <span className="e" aria-hidden="true"><Glyph e={ROLE_EMOJI[x.id]} size={28} /></span><b>{SHORT[x.id]}</b>
          </button>
        ))}
      </div>
    ), go: save, ok: roles.length > 0 },
  ];
  const st = steps[step];
  return (
    <div className="n-wrap">
      <div className="n-emoji" aria-hidden="true"><Glyph e={st.e} size={80} /></div>
      <h1 className="n-title">{st.t}</h1>
      <p className="n-note">{step + 1} / {steps.length}</p>
      {st.body}
      {err && <p className="n-err" role="alert">{err}</p>}
      <button type="button" className="n-post" disabled={!st.ok} onClick={st.go}>{step < steps.length - 1 ? <>Next<Icon name="chev" size={20} /></> : <><Icon name="check" size={20} />Join</>}</button>
      <p className="n-note"><Icon name="shield" size={16} />Set your own price. No phone numbers.</p>
    </div>
  );
}
