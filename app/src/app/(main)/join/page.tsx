'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { loadAccount, makeAccount, saveAccount } from '@/accounts/account';
import { useSession, syncProfile } from '@/auth/session';
import { useLocal } from '@/lib/bus';
import { loadContact, parseContact, saveContact } from '@/lib/contact';
import { hasPhone } from '@/lib/privacy';
import { CATEGORIES, type Category } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { Glyph } from '@/ui/Glyph';
import { Icon } from '@/ui/Icon';

type Step = 'name' | 'reach' | 'follow';

/**
 * One account for everyone, in 3 screens: name, where Echo's bot reaches you (WhatsApp or email, required), what you follow.
 * Roles go in the bio later. An older account with no way to reach it opens straight on the second screen.
 */
export default function Join() {
  const r = useRouter();
  const [picked, setStep] = useState<Step | null>(null);
  const [name, setName] = useState('');
  const [typed, setReach] = useState<string | null>(null);
  const [area, setArea] = useState('');
  const [topics, setTopics] = useState<Category[]>([]);
  const [err, setErr] = useState('');
  const session = useSession();
  // /join?reach (from Settings) changes only where the bot reaches you.
  const had = useLocal(() => ({ account: !!loadAccount(), contact: loadContact()?.value ?? '', change: new URLSearchParams(window.location.search).has('reach') }), { account: false, contact: '', change: false });
  const onlyReach = (had.account && !had.contact) || had.change;
  const step: Step = picked ?? (onlyReach ? 'reach' : 'name');
  // Already gave a number or email (when posting): no need to ask again.
  const [asked, setAsked] = useState(false);
  const needReach = !had.contact || had.change || asked;
  const total = needReach ? 3 : 2;
  // Signed in with an email code: that email is the first suggestion; when changing, the current one.
  const reach = typed ?? ((had.change ? had.contact : '') || session.email || '');

  const toReach = () => { if (hasPhone(name)) { setErr('No phone numbers.'); return; } setErr(''); setStep(needReach ? 'reach' : 'follow'); };
  const toFollow = () => {
    const c = parseContact(reach);
    if (!c.ok) { setErr(c.message); return; }
    saveContact({ kind: c.kind, value: c.value, optedInAt: Date.now() });
    setAsked(true);
    setErr('');
    if (onlyReach) r.push('/you'); else setStep('follow');
  };
  const save = () => {
    if (!loadContact()) { setStep('reach'); setErr('Add a WhatsApp number or email.'); return; }
    const res = makeAccount({ name, area, topics });
    if (!res.ok) { setErr(res.message); if (res.field === 'name') setStep('name'); return; }
    const a = session.userId ? { ...res.account, userId: session.userId } : res.account;
    saveAccount(a);
    void syncProfile(a);
    r.push('/you');
  };
  const toggle = (c: Category) => setTopics((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const ok = name.trim().length >= 2;
  const n = step === 'name' ? 1 : step === 'reach' ? 2 : total;
  return (
    <div className="n-wrap j-wrap">
      {!onlyReach && <p className="j-step" role="img" aria-label={`Step ${n} of ${total}`}>{(total === 3 ? [1, 2, 3] : [1, 2]).map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</p>}
      {step === 'name' && (
        <>
          <span className="j-ic" aria-hidden="true"><Icon name="user" size={64} /></span>
          <h1 className="n-title">Your name</h1>
          <input className="n-text j-in" value={name} autoFocus maxLength={40} aria-label="Your name" placeholder="Name" autoComplete="name"
            onChange={(e) => { setName(e.target.value); setErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && ok) toReach(); }} />
          {err && <p className="n-err" role="alert">{err}</p>}
          <button type="button" className="n-post" disabled={!ok} onClick={toReach}>Next<Icon name="chev" size={20} /></button>
        </>
      )}
      {step === 'reach' && (
        <form className="j-form" onSubmit={(e) => { e.preventDefault(); toFollow(); }}>
          <span className="j-ic" aria-hidden="true"><Icon name="chat" size={64} /></span>
          <h1 className="n-title">Reach you</h1>
          <input className="n-text j-in" value={reach} autoFocus maxLength={254} inputMode="email" autoComplete="email"
            aria-label="WhatsApp number or email" aria-describedby="j-why" placeholder="WhatsApp or email" aria-invalid={!!err}
            onChange={(e) => { setReach(e.target.value); setErr(''); }} />
          {err && <p className="n-err" role="alert">{err}</p>}
          <button type="submit" className="n-post" disabled={!reach.trim()}>{onlyReach ? <><Icon name="check" size={20} />Save</> : <>Next<Icon name="chev" size={20} /></>}</button>
          {!onlyReach && <button type="button" className="j-back" onClick={() => { setErr(''); setStep('name'); }}><Icon name="back" size={18} />Back</button>}
          <p className="n-note" id="j-why"><Icon name="shield" size={16} />Only Tornship&apos;s bot uses it, to tell you about replies and offers. Never shown. Reply STOP to end.</p>
        </form>
      )}
      {step === 'follow' && (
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
          <button type="button" className="j-back" onClick={() => setStep(needReach ? 'reach' : 'name')}><Icon name="back" size={18} />Back</button>
        </>
      )}
      {!session.userId && step === 'name' && <p className="n-note"><Icon name="phone" size={16} />Saved on this phone. No password.</p>}
    </div>
  );
}
