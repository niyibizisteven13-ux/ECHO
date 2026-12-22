'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { investBrief, plural } from '@/brain/invest';
import { businessKind, playbook } from '@/brain/business';
import { suggestDeal } from '@/brain/deal';
import { DealTerms, DealTrack } from '@/invest/Deal';
import { useLocal } from '@/lib/bus';
import { loadContact } from '@/lib/contact';
import { loadOffers, OFFER_LABEL, PITCH_WARNING } from '@/lib/offers';
import type { StoredProblem } from '@/lib/problems';
import { OasisMark } from '@/solve/OasisMark';
import { Icon } from '@/ui/Icon';
import { OasisSheet } from '@/ui/Oasis';
import { OfferForm } from '@/ui/sheets';
import { useProblems } from '@/ui/hooks';
import { usePost } from '@/ui/usePost';

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const rwf = (n: number) => 'RWF ' + n.toLocaleString('en-US');

/** Invest: Oasis's brief from the post's own numbers, then the offer. Echo never moves money. */
export default function InvestPage() {
  const { id } = useParams<{ id: string }>();
  const p = useProblems().find((x) => x.id === id);
  if (!p) return <div className="e-empty"><b>Post not found</b><Link href="/" className="e-btn sm">Home</Link></div>;
  return <Invest p={p} />;
}

function Invest({ p }: { p: StoredProblem }) {
  const { ev, sol } = usePost(p);
  const b = investBrief(p, ev, sol);
  const offers = useLocal(() => loadOffers(p.id), [], [p.id]);
  const [saved, setSaved] = useState(false);
  // The founder's terms, or Oasis's pick for the stage when the pitch has none.
  const pick = suggestDeal(b.stage);
  const terms = p.pitch?.deal ?? pick.terms;
  const wantsMoney = !!p.pitch && (p.pitch.ask > 0 || p.pitch.needs.includes('money'));
  const mine = [...offers].reverse().find((o) => o.kind === 'money' && o.step);
  const contact = useLocal(loadContact, null);
  const [oasis, setOasis] = useState(false);
  const score = (label: string, v: number) => (
    <div className="iv-score" role="img" aria-label={`${label}: ${v} out of 100`}>
      <span aria-hidden="true">{label}</span><i aria-hidden="true"><b style={{ width: v + '%' }} /></i><em aria-hidden="true">{v}</em>
    </div>
  );
  return (
    <div className="rp iv">
      <header className="rp-head">
        <p className="rp-eye">Invest{p.area ? ` · ${p.area}` : ''}{p.sample ? ' · Sample' : ''}</p>
        <h1 className="rp-office">{cap(p.title.replace(/^Pitch:\s*/i, ''))}</h1>
        <p className="iv-stage"><span className="iv-pill">{b.stage}</span>{b.headline}</p>
        <div className="rp-tools">
          <button type="button" className="rp-change" onClick={() => setOasis(true)}><OasisMark size={18} />Ask Oasis</button>
        </div>
      </header>

      {p.pitch && (
        <section className="iv-sec" aria-labelledby="iv-ask">
          <h2 id="iv-ask">The ask</h2>
          {p.pitch.ask > 0 && <p className="iv-big">{rwf(p.pitch.ask)}</p>}
          {p.pitch.uses.length > 0 && <ul className="iv-list">{p.pitch.uses.map((u) => <li key={u}>{u}</li>)}</ul>}
          {p.pitch.needs.length > 0 && <p className="iv-muted">Also needs: {p.pitch.needs.map((n) => OFFER_LABEL[n]).join(', ')}</p>}
        </section>
      )}

      {wantsMoney && <DealTerms amount={p.pitch!.ask} terms={terms} founder={!!p.pitch?.deal} why={pick.why} />}

      <section className="iv-sec" aria-labelledby="iv-know">
        <h2 id="iv-know">What we know</h2>
        <ul className="iv-list">{b.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <div className="iv-scores">{score('Problem is real', b.scores.problem)}{score('People would pay', b.scores.business)}{score('Fix works', b.scores.solution)}</div>
        <p className="iv-muted">Source: this post&apos;s own numbers on Tornship.</p>
      </section>

      {b.money && (
        <section className="iv-sec" aria-labelledby="iv-money">
          <h2 id="iv-money">Money, roughly</h2>
          <p className="iv-p">{b.money.text}</p>
          <p className="iv-muted">Oasis guess from similar small businesses. Ask the founder for real prices.</p>
        </section>
      )}

      <section className="iv-sec" aria-labelledby="iv-risk">
        <h2 id="iv-risk">Risks</h2>
        <ul className="iv-list">{b.risks.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>

      <section className="iv-sec" aria-labelledby="iv-q">
        <h2 id="iv-q">Ask before you pay</h2>
        <ol className="rp-steps iv-q">{b.questions.map((q, i) => <li key={q}><span className="rp-n">{i + 1}</span><div><b>{q}</b></div></li>)}</ol>
      </section>

      <section className="iv-sec" aria-labelledby="iv-parts">
        <h2 id="iv-parts">Pay in parts</h2>
        <ul className="iv-parts">{b.parts.map((x) => <li key={x.when}><b>{x.share}%</b><span>{x.when}</span></li>)}</ul>
      </section>

      <section className="iv-sec" aria-labelledby="iv-safe">
        <h2 id="iv-safe">Stay safe</h2>
        <ul className="iv-list">{b.safe.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>

      {mine && <DealTrack postId={p.id} title={p.title} uses={p.pitch?.uses ?? []} units={plural(playbook(businessKind(p)).unit)} offer={mine} />}

      <section className="iv-sec iv-offer" aria-labelledby="iv-off">
        <h2 id="iv-off">Make an offer</h2>
        {saved ? (
          <ul className="iv-ticks" aria-label="What Tornship does next">
            <li><Icon name="check" size={16} />Offer saved</li>
            <li><Icon name="check" size={16} />Tornship&apos;s bot tells the founder</li>
            <li><Icon name="check" size={16} />Bot checks with you in 3 days</li>
            {!contact && <li><Link href="/join">Add WhatsApp or email for replies</Link></li>}
            <li className="iv-muted">Practice: nothing is sent until Tornship&apos;s WhatsApp and email are live.</li>
          </ul>
        ) : <OfferForm p={p} terms={wantsMoney ? terms : undefined} onDone={() => setSaved(true)} />}
        {offers.length > 0 && <p className="iv-muted">{offers.length} {offers.length === 1 ? 'offer' : 'offers'} from this phone</p>}
      </section>

      <p className="rp-note">{PITCH_WARNING} Oasis can be wrong: it only reads the numbers on this post.</p>
      {oasis && <OasisSheet screen={'/invest/' + p.id} auto={`Is "${p.title}" worth backing? What should I check before I back it?`} onClose={() => setOasis(false)} />}
    </div>
  );
}
