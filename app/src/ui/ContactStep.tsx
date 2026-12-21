'use client';
import { useState } from 'react';
import { parseContact, saveContact } from '@/lib/contact';
import { Icon } from './Icon';

/** One screen: where Echo's bot sends replies. WhatsApp number or email. Asked once, with consent. */
export function ContactStep({ onDone }: { onDone: () => void }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const c = parseContact(v);
    if (!c.ok) { setErr(c.message); return; }
    saveContact({ kind: c.kind, value: c.value, optedInAt: Date.now() });
    onDone();
  };
  return (
    <form className="n-wrap j-wrap" onSubmit={save}>
      <span className="j-ic" aria-hidden="true"><Icon name="chat" size={64} /></span>
      <h1 className="n-title">Get replies</h1>
      <input className="n-text j-in" value={v} autoFocus maxLength={254} inputMode="email" autoComplete="email"
        aria-label="WhatsApp number or email" placeholder="WhatsApp or email" onChange={(e) => { setV(e.target.value); setErr(''); }} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <button type="submit" className="n-post" disabled={!v.trim()}><Icon name="check" size={20} />Save</button>
      <button type="button" className="j-back" onClick={onDone}>Skip</button>
      <p className="n-note"><Icon name="shield" size={16} />Only Tornship&apos;s bot uses it. Never shown. Reply STOP to end.</p>
    </form>
  );
}
