'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { confirm, decline, deliver, isOpen, refund, say, setPrice, type HelpRequest, type Side } from '@/help/flow';
import { rwf, split, suggestPrice } from '@/help/money';
import { commit, findHelp, practicePay } from '@/help/store';
import { useLocal } from '@/lib/bus';
import { Icon } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';

type IconName = Parameters<typeof Icon>[0]['name'];

/** One paid-help request. One state on top (one big button), the chat under it. */
export default function HelpPage() {
  const { id } = useParams<{ id: string }>();
  const r = useLocal<HelpRequest | null | undefined>(() => findHelp(id), undefined, [id]);
  const [err, setErr] = useState('');
  if (r === undefined) return null; // reading the phone's storage
  if (!r) return <main className="e-empty"><b>Not found</b><Link href="/you" className="e-btn sm">Back</Link></main>;
  // On this phone, a request to your own helper profile is yours to answer.
  const side: Side = r.helperId === 'me' ? 'helper' : 'solver';
  const run = (s: ReturnType<typeof setPrice>) => { const out = commit(s); setErr(out.ok ? '' : out.message); };
  return (
    <main className="h-page">
      <header className="h-top">
        <Link href={side === 'helper' ? '/contributors/desk' : '/post/' + r.postId} className="e-ibtn" aria-label="Back"><Icon name="back" size={22} /></Link>
        <h1>{r.title}</h1>
      </header>
      <p className="h-who">{side === 'solver' ? <>Helper: {r.helperName}{r.helperVerified && <Verified />}{r.sample && ' · Sample'}</> : 'You are the helper'}</p>
      <State r={r} side={side} run={run} />
      {err && <p className="n-err" role="alert">{err}</p>}
      <Chat r={r} side={side} />
    </main>
  );
}

function Big({ icon, title, children }: { icon: IconName; title: string; children?: React.ReactNode }) {
  return (
    <section className="h-state" aria-live="polite">
      <span aria-hidden="true"><Icon name={icon} size={56} /></span>
      <h2 className="n-title">{title}</h2>
      {children}
    </section>
  );
}

const Practice = () => <p className="n-note"><Icon name="shield" size={16} />Practice: no money moves yet.</p>;

function Split({ price }: { price: number }) {
  const s = split(price);
  return (
    <details>
      <summary className="n-note">How it splits</summary>
      <dl className="h-split"><dt>Helper gets</dt><dd>{rwf(s.payout)}</dd><dt>Tornship fee</dt><dd>{rwf(s.fee)}</dd><dt>You pay</dt><dd>{rwf(s.price)}</dd></dl>
    </details>
  );
}

function State({ r, side, run }: { r: HelpRequest; side: Side; run: (s: ReturnType<typeof setPrice>) => void }) {
  const [price, setP] = useState(String(suggestPrice(r.ask)));
  const [note, setNote] = useState('');
  const now = () => Date.now();
  const n = Number(price);

  if (r.status === 'declined') return <Big icon="stop" title="Cancelled" />;
  if (r.status === 'refunded') return <Big icon="repeat" title="Refunded"><Practice /></Big>;
  if (r.status === 'done') return side === 'helper'
    ? <Big icon="money" title={`You get ${rwf(r.payout ?? 0)}`}><Practice /></Big>
    : <Big icon="party" title="Done">{r.price && <Split price={r.price} />}</Big>;

  if (side === 'solver') {
    if (r.status === 'asked') return <Big icon="clock" title="Waiting for price"><button type="button" className="j-back" onClick={() => run(decline(r, now()))}>Cancel</button></Big>;
    if (r.status === 'priced') return (
      <Big icon="money" title={`Pay ${rwf(r.price!)}`}>
        <button type="button" className="n-post" onClick={() => run(practicePay(r))}><Icon name="lock" size={20} />Pay {rwf(r.price!)}</button>
        <Split price={r.price!} />
        <button type="button" className="j-back" onClick={() => run(decline(r, now()))}>Cancel</button>
        <Practice />
      </Big>
    );
    if (r.status === 'paid') return <Big icon="wrench" title="Work started"><p className="n-note"><Icon name="lock" size={16} />Tornship holds {rwf(r.price!)} until you confirm.</p></Big>;
    return (
      <Big icon="check" title="Work done?">
        <button type="button" className="n-post" onClick={() => run(confirm(r, now()))}><Icon name="check" size={20} />Confirm</button>
        <button type="button" className="j-back" onClick={() => run(refund(r, now()))}><Icon name="alert" size={18} />Problem: refund</button>
      </Big>
    );
  }

  if (r.status === 'asked') return (
    <Big icon="tag" title="Set your price">
      <p className="n-note">{r.ask}</p>
      <input className="n-text h-price" inputMode="numeric" value={price} aria-label="Price in RWF" onChange={(e) => setP(e.target.value.replace(/\D/g, '').slice(0, 6))} />
      {n > 0 && <p className="n-note">You get {rwf(split(n).payout)} · Tornship fee {rwf(split(n).fee)}</p>}
      <button type="button" className="n-post" disabled={!n} onClick={() => run(setPrice(r, n, now()))}><Icon name="send" size={20} />Send price</button>
      <button type="button" className="j-back" onClick={() => run(decline(r, now()))}>Decline</button>
    </Big>
  );
  if (r.status === 'priced') return <Big icon="clock" title="Waiting for payment" />;
  if (r.status === 'paid') return (
    <Big icon="wrench" title="Do the work">
      <textarea className="n-text" rows={3} maxLength={500} value={note} aria-label="What you did" placeholder="What you did (optional)" onChange={(e) => setNote(e.target.value)} />
      <button type="button" className="n-post" onClick={() => run(deliver(r, note, now()))}><Icon name="check" size={20} />Mark done</button>
      <p className="n-note">You get {rwf(r.payout!)} when it is confirmed.</p>
    </Big>
  );
  return <Big icon="clock" title="Waiting to confirm" />;
}

function Chat({ r, side }: { r: HelpRequest; side: Side }) {
  const [t, setT] = useState('');
  const [err, setErr] = useState('');
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const s = commit(say(r, side, t, Date.now()));
    if (!s.ok) { setErr(s.message); return; }
    setT(''); setErr('');
  };
  const who = (f: Side) => (f === side ? 'You' : f === 'helper' ? r.helperName : f === 'solver' ? 'Solver' : 'Oasis');
  return (
    <section aria-label="Chat">
      <ul className="h-chat">
        {r.msgs.map((m) => (
          <li key={m.id} className={'h-msg' + (m.from === side ? ' me' : '')}>{m.text}<small>{who(m.from)}{m.via !== 'app' ? ` · by ${m.via === 'whatsapp' ? 'WhatsApp' : 'email'}` : ''}</small></li>
        ))}
      </ul>
      {isOpen(r) && (
        <form className="h-say" onSubmit={send}>
          <textarea className="n-text" rows={1} maxLength={500} value={t} aria-label="Message" placeholder="Message" onChange={(e) => { setT(e.target.value); setErr(''); }} />
          <button type="submit" className="e-ibtn" aria-label="Send" disabled={!t.trim()}><Icon name="send" size={20} /></button>
        </form>
      )}
      {err && <p className="n-err" role="alert">{err}</p>}
      <p className="n-note"><Icon name="chat" size={16} />Tornship&apos;s bot passes messages by WhatsApp or email. Numbers stay hidden.</p>
    </section>
  );
}
