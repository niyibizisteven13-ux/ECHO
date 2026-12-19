'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { effectiveOrigin } from '@/evidence/score';
import { loadMe, saveMe, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { useActive, useProblems } from './hooks';
import { Icon } from './Icon';
import { Media } from './Media';
import { EvidenceSheet, ProofSheet, SolveSheet } from './sheets';
import { ago, usePost } from './usePost';

const short = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n));
const emojiOf = (p: StoredProblem) => CAT_EMOJI[(p.category as Category) ?? 'other'] ?? '📌';

function share(p: StoredProblem) {
  const url = `${location.origin}/post/${p.id}`;
  const text = `${p.title} — do you have this problem too?`;
  if (navigator.share) { navigator.share({ title: 'Echo', text, url }).catch(() => {}); return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener,noreferrer');
}

/** One post, like Instagram: who and where on top, the square picture, actions, then the words. */
export function Card({ p }: { p: StoredProblem }) {
  const { mine, ev, origin } = usePost(p);
  const [sheet, setSheet] = useState<'solve' | 'proof' | 'add' | null>(null);
  const [burst, setBurst] = useState(0);
  const last = useRef(0);
  const metoo = () => saveMe(p.id, { ...loadMe(p.id), experienced: !loadMe(p.id).experienced });
  const tap = () => {
    const t = Date.now();
    if (t - last.current < 300) { if (!loadMe(p.id).experienced) metoo(); setBurst((b) => b + 1); }
    last.current = t;
  };
  const unconfirmed = origin === 'community' && effectiveOrigin(origin, ev) === 'community';
  const time = ago(p.at);
  return (
    <article className="f-card" aria-label={p.title}>
      <header className="f-head">
        <span className="f-av" aria-hidden="true">{emojiOf(p)}</span>
        <span className="f-who">
          <b>{p.anon === false ? 'Neighbour' : 'Someone'} in {p.area || 'Rwanda'}</b>
          <small>{[time, p.sample ? 'Sample' : '', unconfirmed ? 'Unconfirmed' : ''].filter(Boolean).join(' · ') || 'Report'}</small>
        </span>
        <button type="button" className="f-solve" onClick={() => setSheet('solve')}><Icon name="bolt" size={18} />Solve</button>
      </header>

      <div className="f-media" onClick={tap}>
        <Media p={p} />
        {burst > 0 && <span key={burst} className="f-burst" aria-hidden="true">🙋</span>}
      </div>

      <div className="f-acts">
        <button type="button" className={'f-act' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} aria-label={`Me too, ${ev.affected}`} onClick={metoo}>
          <span aria-hidden="true">🙋</span><b>{short(ev.affected)}</b>
        </button>
        <button type="button" className="f-act" aria-label={`Proof, ${ev.wouldPay} would pay`} onClick={() => setSheet('proof')}>
          <span aria-hidden="true">💵</span><b>{short(ev.wouldPay)}</b>
        </button>
        <button type="button" className="f-act" aria-label="Share" onClick={() => share(p)}><span aria-hidden="true">↗️</span></button>
        <button type="button" className={'f-act end' + (mine.saved ? ' on' : '')} aria-pressed={mine.saved} aria-label="Save" onClick={() => saveMe(p.id, { ...loadMe(p.id), saved: !loadMe(p.id).saved })}>
          <span aria-hidden="true">🔖</span>
        </button>
      </div>

      <div className="f-text">
        <h2 className="f-title">{p.title}</h2>
        {(p.quote || p.body) && <p className="f-quote">{p.quote ? `“${p.quote}”` : p.body}</p>}
      </div>

      {sheet === 'solve' && <SolveSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'proof' && <ProofSheet p={p} onAdd={() => setSheet('add')} onClose={() => setSheet(null)} />}
      {sheet === 'add' && <EvidenceSheet p={p} onClose={() => setSheet(null)} />}
    </article>
  );
}

/** Stories on top: my post button, then each problem I am solving with a ring that fills as it moves. */
export function Stories() {
  const active = useActive();
  const posts = useProblems();
  return (
    <nav className="st-row" aria-label="My projects">
      <Link href="/new" className="st-item">
        <span className="st-ring add"><span className="st-in"><Icon name="plus" size={26} /></span></span>
        <small>Post</small>
      </Link>
      {active.map((a) => {
        const p = posts.find((x) => x.id === a.id);
        return (
          <Link key={a.id} href={a.state ? `/solve/${a.id}` : `/team/${a.id}`} className="st-item" aria-label={`${a.title}, ${a.pct}% done`}>
            <span className="st-ring" style={{ ['--p' as string]: `${a.pct}%` }}><span className="st-in" aria-hidden="true">{p ? emojiOf(p) : '📌'}</span></span>
            <small aria-hidden="true">{a.ask.text.replace(/^\p{Extended_Pictographic}\S*\s/u, '')}</small>
          </Link>
        );
      })}
    </nav>
  );
}

/** The feed: cards one under the other. */
export function Feed({ posts }: { posts: StoredProblem[] }) {
  if (!posts.length) return <div className="e-empty"><b>No problems yet</b><Link href="/new" className="e-btn sm">Post</Link></div>;
  return <div className="f-list">{posts.map((p) => <Card key={p.id} p={p} />)}</div>;
}
