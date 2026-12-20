'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { makeAccount, saveAccount } from '@/accounts/account';
import { useSession, syncProfile } from '@/auth/session';
import { hasPhone } from '@/lib/privacy';
import { CATEGORIES, type Category } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { Glyph } from '@/ui/Glyph';
import { Icon } from '@/ui/Icon';

/** One account for everyone, in 2 screens: name, then what you follow. Roles go in the bio later. */
export default function Join() {
  const r = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [topics, setTopics] = useState<Category[]>([]);
  const [err, setErr] = useState('');
  const session = useSession();
  const toFollow = () => { if (hasPhone(name)) { setErr('No phone numbers.'); return; } setErr(''); setStep(1); };
  const save = () => {
    const res = makeAccount({ name, area, topics });
    if (!res.ok) { setErr(res.message); if (res.field === 'name') setStep(0); return; }
    const a = session.userId ? { ...res.account, userId: session.userId } : res.account;
    saveAccount(a);
    void syncProfile(a);
    r.push('/you');
  };
  const toggle = (c: Category) => setTopics((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const ok = name.trim().length >= 2;
  return (
    <div className="n-wrap j-wrap">
      {step === 0 ? (
        <>
          <span className="j-ic" aria-hidden="true"><Icon name="user" size={64} /></span>
          <h1 className="n-title">Your name</h1>
          <input className="n-text j-in" value={name} autoFocus maxLength={40} aria-label="Your name" placeholder="Name"
            onChange={(e) => { setName(e.target.value); setErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && ok) toFollow(); }} />
          {err && <p className="n-err" role="alert">{err}</p>}
          <button type="button" className="n-post" disabled={!ok} onClick={toFollow}>Next<Icon name="chev" size={20} /></button>
        </>
      ) : (
        <>
          <span className="j-ic" aria-hidden="true"><Icon name="eye" size={64} /></span>
          <h1 className="n-title">Follow</h1>
          <div className="j-topics" role="group" aria-label="Topics">
            {CATEGORIES.filter((c) => c.id !== 'other').map((c) => (
              <button key={c.id} type="button" className={'n-chip' + (topics.includes(c.id) ? ' on' : '')} aria-pressed={topics.includes(c.id)} onClick={() => toggle(c.id)}>
                <Glyph e={CAT_EMOJI[c.id]} size={18} />{c.label}
              </button>
            ))}
          </div>
          <label className="n-chip j-area"><Icon name="pin" size={18} /><input value={area} maxLength={60} aria-label="Area" placeholder="Area" onChange={(e) => { setArea(e.target.value); setErr(''); }} /></label>
          {err && <p className="n-err" role="alert">{err}</p>}
          <button type="button" className="n-post" onClick={save}><Icon name="check" size={20} />Done</button>
          <button type="button" className="j-back" onClick={() => setStep(0)}><Icon name="back" size={18} />Back</button>
        </>
      )}
      {!session.userId && <p className="n-note"><Icon name="phone" size={16} />Saved on this phone only. No password.</p>}
    </div>
  );
}
