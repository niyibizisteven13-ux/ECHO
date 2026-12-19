'use client';
import { useEffect, useRef, useState } from 'react';
import { effectiveOrigin } from '@/evidence/score';
import { loadMe, saveMe, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { OasisMark } from '@/solve/OasisMark';
import { Icon } from './Icon';
import { PostVisual } from './PostVisual';
import { EvidenceSheet, ProofSheet, SolveSheet } from './sheets';
import { ago, usePost } from './usePost';

const short = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n));

function share(p: StoredProblem) {
  const url = `${location.origin}/post/${p.id}`;
  const text = `${p.title} — do you have this problem too?`;
  if (navigator.share) { navigator.share({ title: 'Echo', text, url }).catch(() => {}); return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener,noreferrer');
}

/** One report, full screen. Like TikTok: picture behind, words bottom-left, actions on the right. */
function Slide({ p }: { p: StoredProblem }) {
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
  const emoji = CAT_EMOJI[(p.category as Category) ?? 'other'] ?? '📌';
  const time = ago(p.at);
  return (
    <article className="r-slide" aria-label={p.title}>
      <div className="r-bg" aria-hidden="true"><PostVisual id={p.id} category={p.category} /></div>
      <div className="r-tap" onClick={tap} aria-hidden="true">
        <span className="r-emoji">{emoji}</span>
        {burst > 0 && <span key={burst} className="r-burst">🙋</span>}
      </div>

      <div className="r-info">
        <div className="r-meta">
          <Icon name="pin" size={16} />{p.area || 'Rwanda'}{time && <span>· {time}</span>}
          {p.sample && <span className="r-tag">Sample</span>}
          {unconfirmed && <span className="r-tag warn">Unconfirmed</span>}
        </div>
        <h2 className="r-title">{p.title}</h2>
        {(p.quote || p.body) && <p className="r-quote">{p.quote ? `“${p.quote}”` : p.body}</p>}
        <button type="button" className="r-solve" onClick={() => setSheet('solve')}><Icon name="bolt" size={20} />Solve</button>
      </div>

      <div className="r-rail">
        <button type="button" className={'r-act' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} aria-label={`Me too, ${ev.affected}`} onClick={metoo}>
          <span className="r-ic">🙋</span><b>{short(ev.affected)}</b>
        </button>
        <button type="button" className="r-act" aria-label={`Proof, ${ev.wouldPay} would pay`} onClick={() => setSheet('proof')}>
          <span className="r-ic">💵</span><b>{short(ev.wouldPay)}</b>
        </button>
        <button type="button" className={'r-act' + (mine.saved ? ' on' : '')} aria-pressed={mine.saved} aria-label="Save" onClick={() => saveMe(p.id, { ...loadMe(p.id), saved: !loadMe(p.id).saved })}>
          <span className="r-ic">🔖</span><b>{mine.saved ? 'Saved' : 'Save'}</b>
        </button>
        <button type="button" className="r-act" aria-label="Share" onClick={() => share(p)}>
          <span className="r-ic">↗️</span><b>Share</b>
        </button>
      </div>

      {sheet === 'solve' && <SolveSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'proof' && <ProofSheet p={p} onAdd={() => setSheet('add')} onClose={() => setSheet(null)} />}
      {sheet === 'add' && <EvidenceSheet p={p} onClose={() => setSheet(null)} />}
    </article>
  );
}

/** Full-screen reports, one per swipe. Opens at `startId` when given. */
export function Reel({ posts, startId, top }: { posts: StoredProblem[]; startId?: string; top?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!startId || !ref.current) return;
    const i = posts.findIndex((p) => p.id === startId);
    if (i > 0) ref.current.scrollTo({ top: i * ref.current.clientHeight });
  }, [startId, posts]);
  return (
    <div className="r-wrap">
      {top && <div className="r-top">{top}</div>}
      <div className="r-feed" ref={ref} tabIndex={0} aria-label="Problems, swipe up for the next">
        {posts.length ? posts.map((p) => <Slide key={p.id} p={p} />) : (
          <div className="r-slide r-empty"><OasisMark size={72} /><h2 className="r-title">No problems yet</h2></div>
        )}
      </div>
    </div>
  );
}
