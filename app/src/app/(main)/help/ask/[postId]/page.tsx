'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { newRequest } from '@/help/flow';
import { commit } from '@/help/store';
import { loadContact } from '@/lib/contact';
import type { Contributor } from '@/contributors/types';
import { ContactStep } from '@/ui/ContactStep';
import { useProblems } from '@/ui/hooks';
import { useContributors } from '@/ui/useCommunity';
import { Icon } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';

/** Pay a helper, step 1 to 3: pick a helper, say what you need, (once) where replies go. */
export default function AskHelper() {
  const { postId } = useParams<{ postId: string }>();
  const r = useRouter();
  const people = useContributors();
  const p = useProblems().find((x) => x.id === postId);
  const [who, setWho] = useState<Contributor | null>(null);
  const [ask, setAsk] = useState('');
  const [err, setErr] = useState('');
  const [made, setMade] = useState<string | null>(null);

  if (!p) return <main className="e-empty"><b>Not found</b><Link href="/" className="e-btn sm">Home</Link></main>;
  if (made) return <ContactStep onDone={() => r.push('/help/' + made)} />;

  if (!who) return (
    <main className="n-wrap j-wrap">
      <span className="j-ic" aria-hidden="true"><Icon name="handshake" size={64} /></span>
      <h1 className="n-title">Pick a helper</h1>
      <ul className="h-list">
        {[...people].sort((a, b) => Number(b.verified) - Number(a.verified)).map((c) => (
          <li key={c.id}>
            <button type="button" className="h-pick" onClick={() => { setWho(c); setAsk(`Help me with: ${p.title}. `); }}>
              <span className="h-av" aria-hidden="true">{c.name.slice(0, 1)}</span>
              <span><b>{c.name}{c.verified && <Verified />}</b><small>{[c.headline, c.location, c.sample ? 'Sample' : ''].filter(Boolean).join(' · ')}</small></span>
              <span className="h-go" aria-hidden="true"><Icon name="chev" size={20} /></span>
            </button>
          </li>
        ))}
      </ul>
      <p className="n-note"><Icon name="shield" size={16} />You pay only if you agree to the price.</p>
    </main>
  );

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const s = commit(newRequest({ postId: p.id, title: p.title, helper: { id: who.id, name: who.name, verified: who.verified, sample: who.sample }, ask }, Date.now()));
    if (!s.ok) { setErr(s.message); return; }
    if (loadContact()) r.push('/help/' + s.req.id); else setMade(s.req.id);
  };
  return (
    <form className="n-wrap j-wrap" onSubmit={send}>
      <span className="j-ic" aria-hidden="true"><Icon name="chat" size={64} /></span>
      <h1 className="n-title">Your ask</h1>
      <p className="h-who">To {who.name}{who.verified && <Verified />}</p>
      <textarea className="n-text" rows={4} maxLength={500} autoFocus value={ask} aria-label="Your ask" onChange={(e) => { setAsk(e.target.value); setErr(''); }} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <button type="submit" className="n-post" disabled={ask.trim().length < 8}><Icon name="send" size={20} />Send</button>
      <button type="button" className="j-back" onClick={() => setWho(null)}><Icon name="back" size={18} />Back</button>
      <p className="n-note"><Icon name="money" size={16} />Price comes next. Tornship holds the money until you confirm.</p>
    </form>
  );
}
