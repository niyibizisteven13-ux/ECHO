'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { loginReady } from '@/auth/client';
import { checkEmail, cleanCode, maskEmail } from '@/auth/email';
import { sendCode, verifyCode } from '@/auth/session';
import { Icon } from '@/ui/Icon';

/** Sign in with an email code: type email, then the 6 digits. No passwords. */
export default function Login() {
  const r = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!loginReady()) return (
    <div className="n-wrap j-wrap">
      <span className="j-ic" aria-hidden="true"><Icon name="clock" size={64} /></span>
      <h1 className="n-title">Login opens soon</h1>
      <p className="n-note">Your account stays on this phone for now.</p>
      <Link href="/you" className="e-btn">Back</Link>
    </div>
  );

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = checkEmail(email);
    if (!c.ok) { setErr(c.message); return; }
    setBusy(true); setErr('');
    const res = await sendCode(c.email);
    setBusy(false);
    if (!res.ok) { setErr(res.message ?? ''); return; }
    setEmail(c.email); setCode(''); setStep('code');
  };
  const verify = async (e?: React.FormEvent, typed = code) => {
    e?.preventDefault();
    if (typed.length !== 6 || busy) return;
    setBusy(true); setErr('');
    const res = await verifyCode(email, typed);
    setBusy(false);
    if (!res.ok) { setErr(res.message ?? ''); return; }
    r.push(res.hasAccount ? '/you' : '/join');
  };

  return step === 'email' ? (
    <form className="n-wrap j-wrap" onSubmit={send}>
      <span className="j-ic" aria-hidden="true"><Icon name="mail" size={64} /></span>
      <h1 className="n-title">Sign in</h1>
      <input className="n-text j-in" type="email" inputMode="email" autoComplete="email" autoFocus value={email} maxLength={254}
        aria-label="Email" placeholder="you@email.com" onChange={(e) => { setEmail(e.target.value); setErr(''); }} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <button type="submit" className="n-post" disabled={busy || !email.includes('@')}><Icon name="send" size={20} />{busy ? 'Sending…' : 'Send code'}</button>
      <p className="n-note"><Icon name="shield" size={16} />No password. No phone number.</p>
    </form>
  ) : (
    <form className="n-wrap j-wrap" onSubmit={verify}>
      <span className="j-ic" aria-hidden="true"><Icon name="lock" size={64} /></span>
      <h1 className="n-title">Enter code</h1>
      <p className="n-note">Sent to {maskEmail(email)}</p>
      <input className="n-text j-in j-code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} maxLength={7}
        aria-label="6-digit code" placeholder="000000" onChange={(e) => { const c = cleanCode(e.target.value); setCode(c); setErr(''); if (c.length === 6) void verify(undefined, c); }} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <button type="submit" className="n-post" disabled={busy || code.length !== 6}><Icon name="check" size={20} />{busy ? 'Checking…' : 'Sign in'}</button>
      <div className="y-btns">
        <button type="button" className="j-back" onClick={() => send()}><Icon name="repeat" size={18} />Resend</button>
        <button type="button" className="j-back" onClick={() => { setStep('email'); setErr(''); }}><Icon name="edit" size={18} />Change email</button>
      </div>
    </form>
  );
}
