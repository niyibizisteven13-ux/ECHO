'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useLocal } from '@/lib/bus';
import { claimPro, loadPro, localStats } from '@/pro/earn';
import { clean, earned, nextStep, proItems, progress, PRO_BAR, type ProKey, type ProStats } from '@/pro/standard';
import { useAccount } from '@/ui/hooks';
import { Icon } from '@/ui/Icon';

/** Where each line of the standard is done, so the next step is one tap away. */
const DO: Partial<Record<ProKey, [string, string]>> = {
  posts: ['/new', 'Post'], proven: ['/you', 'Share'], answers: ['/discover', 'Answer'], solved: ['/solve', 'Solve'],
};

const ZERO: ProStats = { posts: 0, proven: 0, answers: 0, solved: 0, days: 0, reports: 0 };
const date = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Professional dashboard, like the one on an Instagram profile, but Pro is earned by work, not switched on.
 * Typographic and quiet: big numbers, hairlines, one action. No badges for show, no colour.
 */
export default function ProPage() {
  const account = useAccount();
  const stats = useLocal(() => localStats(account), ZERO, [account]);
  const pro = useLocal(loadPro, null);
  const [err, setErr] = useState('');
  const items = proItems(stats);
  const pct = Math.round(progress(stats) * 100);
  const ready = earned(stats);
  const next = nextStep(stats);
  const weakest = items.filter((x) => !x.ok && DO[x.key]).sort((a, b) => a.have / a.need - b.have / b.need)[0]?.key;

  const claim = () => {
    const r = claimPro(account, stats);
    setErr(r.ok ? '' : r.message);
    if (r.ok) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="px">
      <header className="px-top">
        <Link href="/you" className="px-back" aria-label="Back to profile"><Icon name="back" size={22} /></Link>
        <span className="px-eyebrow">Professional</span>
        <span aria-hidden="true" />
      </header>

      {pro ? (
        <section className="px-hero" aria-labelledby="px-h">
          <span className="px-mark" aria-hidden="true">PRO</span>
          <h1 id="px-h" className="px-h">{account?.org || account?.name || 'You'}</h1>
          <p className="px-sub">Pro since {date(pro.since)}{pro.practice ? ' · practice' : ''}</p>
          <ul className="px-open">
            <li><Link href="/contributors/desk/post"><span><b>Post as Pro</b><small>Links, articles, documents, under your name</small></span><Icon name="chev" size={18} /></Link></li>
            <li><Link href="/contributors/desk"><span><b>Paid help</b><small>People can ask you. Practice: no money moves</small></span><Icon name="chev" size={18} /></Link></li>
            <li><Link href="/contributors/desk/analyse"><span><b>Analyse questions</b><small>Your verdict shows on the post</small></span><Icon name="chev" size={18} /></Link></li>
            <li><Link href="/?feed=pros"><span><b>Pros in the feed</b><small>Your posts appear in the Pros section</small></span><Icon name="chev" size={18} /></Link></li>
          </ul>
        </section>
      ) : (
        <section className="px-hero" aria-labelledby="px-h">
          <p className="px-pct" aria-label={`${pct} percent of the way`}>{pct}<span>%</span></p>
          <h1 id="px-h" className="px-h">Pro is earned.</h1>
          <p className="px-sub">Share problems, get proof, answer people, solve. When every line is done, you become Pro: your name on posts, the Pros section, and people can ask you for paid help.</p>
          <div className="px-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
        </section>
      )}

      <section aria-labelledby="px-std">
        <h2 id="px-std" className="px-label">The standard</h2>
        <ol className="px-list">
          {items.map((i) => (
            <li key={i.key} className={i.ok ? 'ok' : ''}>
              <span className="px-n" aria-hidden="true">{Math.min(i.have, i.need)}<small>/{i.need}</small></span>
              <span className="px-what"><b>{i.label}</b><small>{i.hint}</small>
                <span className="px-line" aria-hidden="true"><i style={{ width: `${Math.min(100, (i.have / i.need) * 100)}%` }} /></span>
              </span>
              <span className="px-state">{i.ok ? <><Icon name="check" size={18} /><span className="e-sr">Done</span></>
                : !pro && DO[i.key] ? <Link href={DO[i.key]![0]} className="px-do" aria-label={`${DO[i.key]![1]}, ${i.have} of ${i.need}`}>{DO[i.key]![1]}</Link>
                : <span className="e-sr">{`${i.have} of ${i.need}`}</span>}</span>
            </li>
          ))}
          <li className={clean(stats) ? 'ok' : ''}>
            <span className="px-n" aria-hidden="true">{stats.reports}</span>
            <span className="px-what"><b>Trust</b><small>Fewer than 3 people reported your posts</small></span>
            <span className="px-state">{clean(stats) && <><Icon name="check" size={18} /><span className="e-sr">Done</span></>}</span>
          </li>
        </ol>
      </section>

      {!pro && (
        <div className="px-foot">
          {next && <p className="px-next"><span>Next</span>{next}</p>}
          {weakest && DO[weakest] && !ready && <Link href={DO[weakest]![0]} className="px-claim px-go">{DO[weakest]![1]}<Icon name="chev" size={18} /></Link>}
          {err && <p className="c-err" role="alert">{err}</p>}
          <button type="button" className={'px-claim' + (ready ? '' : ' quiet')} disabled={!ready} onClick={claim}>{ready ? 'Become Pro' : `Become Pro · ${pct}%`}</button>
          <p className="px-fine">Tornship checks these numbers on its server. Nobody can buy or ask for Pro. {PRO_BAR.days} days on Tornship is part of it.</p>
        </div>
      )}
    </div>
  );
}
