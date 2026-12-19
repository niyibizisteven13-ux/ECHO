'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { makeAccount, saveAccount } from '@/accounts/account';
import { KINDS, kindInfo, type AccountKind } from '@/accounts/types';
import { hasPhone } from '@/lib/privacy';
import { CATEGORIES, type Category } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { Icon } from '@/ui/Icon';

/** Make an account in 3 screens: who you are, your name, what you follow. */
export default function Join() {
  const r = useRouter();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<AccountKind | null>(null);
  const [name, setName] = useState('');
  const [org, setOrg] = useState('');
  const [area, setArea] = useState('');
  const [topics, setTopics] = useState<Category[]>([]);
  const [err, setErr] = useState('');
  const k = kind ? kindInfo(kind) : null;

  const pick = (id: AccountKind) => { setKind(id); setErr(''); setStep(1); };
  const toName = () => {
    if (hasPhone(name) || hasPhone(org)) { setErr('No phone numbers.'); return; }
    setErr(''); setStep(2);
  };
  const save = () => {
    if (!kind) return;
    const res = makeAccount({ kind, name, org, area, topics });
    if (!res.ok) { setErr(res.message); if (res.field !== 'area') setStep(1); return; }
    saveAccount(res.account);
    r.push(kind === 'helper' ? '/contributors' : '/you');
  };
  const toggle = (c: Category) => setTopics((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const nameOk = name.trim().length >= 2 && (!k?.orgRequired || org.trim().length >= 2);

  return (
    <div className="n-wrap j-wrap">
      {step === 0 && (
        <>
          <h1 className="n-title">Who are you?</h1>
          <div className="t-grid n2 j-kinds" role="group" aria-label="Account type">
            {KINDS.map((x) => (
              <button key={x.id} type="button" className={'t-tile sm' + (kind === x.id ? ' on' : '')} aria-pressed={kind === x.id} onClick={() => pick(x.id)}>
                <span className="e" aria-hidden="true">{x.emoji}</span><b>{x.label}</b><small>{x.gets}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {step === 1 && k && (
        <>
          <div className="n-emoji" aria-hidden="true">{k.emoji}</div>
          <h1 className="n-title">Your name</h1>
          <input className="n-text j-in" value={name} autoFocus maxLength={40} aria-label="Your name" placeholder="Name"
            onChange={(e) => { setName(e.target.value); setErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && nameOk) toName(); }} />
          {k.org && <input className="n-text j-in" value={org} maxLength={80} aria-label={k.org} placeholder={k.org + (k.orgRequired ? '' : ' (optional)')}
            onChange={(e) => { setOrg(e.target.value); setErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && nameOk) toName(); }} />}
          {err && <p className="n-err" role="alert">{err}</p>}
          <button type="button" className="n-post" disabled={!nameOk} onClick={toName}>Next<Icon name="chev" size={20} /></button>
          {k.org && <p className="n-note"><Icon name="shield" size={16} />Shown as “Not verified” until Echo checks it.</p>}
        </>
      )}
      {step === 2 && k && (
        <>
          <div className="n-emoji" aria-hidden="true">👀</div>
          <h1 className="n-title">What you follow</h1>
          <div className="j-topics" role="group" aria-label="Topics">
            {CATEGORIES.filter((c) => c.id !== 'other').map((c) => (
              <button key={c.id} type="button" className={'n-chip' + (topics.includes(c.id) ? ' on' : '')} aria-pressed={topics.includes(c.id)} onClick={() => toggle(c.id)}>
                <span aria-hidden="true">{CAT_EMOJI[c.id]}</span>{c.label}
              </button>
            ))}
          </div>
          <label className="n-chip j-area"><Icon name="pin" size={18} /><input value={area} maxLength={60} aria-label="Area" placeholder="Area, e.g. Huye" onChange={(e) => { setArea(e.target.value); setErr(''); }} /></label>
          {err && <p className="n-err" role="alert">{err}</p>}
          <button type="button" className="n-post" onClick={save}><Icon name="check" size={20} />Create account</button>
        </>
      )}
      {step > 0 && <button type="button" className="j-back" onClick={() => setStep(step - 1)}><Icon name="back" size={18} />Back</button>}
      <p className="n-note"><Icon name="shield" size={16} />Saved on this phone until login opens.</p>
    </div>
  );
}
