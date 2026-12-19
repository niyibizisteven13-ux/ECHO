'use client';
import Link from 'next/link';
import { useState } from 'react';
import { effectiveOrigin, originText } from '@/evidence/score';
import { CATEGORIES, loadMe, saveMe, type StoredProblem } from '@/lib/problems';
import { OasisMark } from '@/solve/OasisMark';
import { Icon } from './Icon';
import { Meters } from './Meters';
import { PostVisual } from './PostVisual';
import { EvidenceSheet, SolveSheet, SourcesSheet, who } from './sheets';
import { ago, usePost } from './usePost';

const FREQ_TXT = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', rare: 'Rarely', unknown: 'Unknown' } as const;

export function PostCard({ p, detail = false }: { p: StoredProblem; detail?: boolean }) {
  const { mine, ev, origin, conf, biz, solv, status, stop } = usePost(p);
  const [sheet, setSheet] = useState<'solve' | 'evidence' | 'sources' | null>(null);
  const eo = effectiveOrigin(origin, ev);
  const community = origin === 'community';
  const toggle = () => saveMe(p.id, { ...loadMe(p.id), experienced: !mine.experienced });
  const time = ago(p.at);
  return (
    <article className="e-post" aria-label={p.title}>
      <div className="e-ph">
        <span className={'e-av ' + (origin === 'direct' || origin === 'community' ? 'o' : '')} aria-hidden="true">
          {origin === 'direct' || origin === 'community' ? <Icon name="user" size={20} /> : <OasisMark size={24} />}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {detail ? (<>
            <b>{originText(origin, ev)}</b>
            <small>{[p.area, p.anon ? 'Identity protected' : null, time || null].filter(Boolean).join(' · ')}</small>
          </>) : <b className="e-place"><Icon name="pin" size={16} />{p.area || 'Rwanda'}{time ? <small> · {time}</small> : null}</b>}
        </div>
        {p.sample && <span className="e-pill">Sample</span>}
        {community && eo === 'community' && <span className="e-pill am">Unconfirmed</span>}
      </div>

      <Link href={'/post/' + p.id} className="e-vis" aria-hidden="true" tabIndex={-1}>
        <PostVisual id={p.id} category={p.category} />
        <span className="e-vt"><span className="e-pill">{CATEGORIES.find((c) => c.id === p.category)?.label ?? 'Problem'}</span></span>
      </Link>

      <div className="e-pb">
        <h2>{detail ? p.title : <Link href={'/post/' + p.id}>{p.title}</Link>}</h2>
        {detail && p.quote && <blockquote className="e-q">“{p.quote}”</blockquote>}
        {detail && !p.quote && p.body && <p className="e-p" style={{ marginTop: 8 }}>{p.body}</p>}
        {detail && p.source && <p className="e-src">Source: {p.source.name}</p>}
      </div>

      {!detail && (
        <div className="e-lite">
          <span className="e-stats" role="img" aria-label={`${ev.affected} have it, ${ev.interviews} talks, ${ev.wouldPay} would pay`}>
            <span aria-hidden="true"><Icon name="metoo" size={18} />{ev.affected}</span>
            <span aria-hidden="true"><Icon name="chat" size={18} />{ev.interviews}</span>
            <span aria-hidden="true"><Icon name="money" size={18} />{ev.wouldPay}</span>
          </span>
          <button className={'e-ibtn' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} aria-label="Me too" onClick={toggle}><Icon name="metoo" size={20} /></button>
          <button className="e-btn pri" onClick={() => setSheet('solve')}><Icon name="bolt" size={18} />Solve</button>
        </div>
      )}

      {detail && (<>
      <section className="e-an" aria-label="Echo analysis">
        <div className="e-anh"><span className="e-h2"><Icon name="spark" size={16} />Echo check</span><span className="e-pill ac">{status}</span></div>
        <dl className="e-rows">
          <div className="e-row"><dt><Icon name="users" size={16} />Who</dt><dd>{who(p)}</dd></div>
          <div className="e-row"><dt><Icon name="clock" size={16} />How often</dt><dd>{FREQ_TXT[ev.frequency]}</dd></div>
          <div className="e-row"><dt><Icon name="repeat" size={16} />Today</dt><dd className={ev.alternative ? '' : 'dim'}>{ev.alternative ?? 'Unknown'}</dd></div>
          <div className="e-row"><dt><Icon name="money" size={16} />Money lost</dt><dd className="dim">{ev.lossVerified ? 'Proven' : 'Not proven'}</dd></div>
        </dl>
        <div className="e-conf">
          <div><b><Icon name="metoo" size={16} />{ev.affected}</b><span>have it</span></div>
          <div><b><Icon name="chat" size={16} />{ev.interviews}</b><span>talks</span></div>
          <div><b><Icon name="money" size={16} />{ev.wouldPay}</b><span>would pay</span></div>
        </div>
        <Meters conf={conf} biz={biz} sol={solv} />
      </section>

      {stop.stop && <div className="e-banner stop" role="note"><b>Echo suggests stopping.</b> {stop.reason}</div>}

      <div className="e-act">
        <button className={'e-btn' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} onClick={toggle}><Icon name="metoo" size={18} />{mine.experienced ? 'Counted' : 'Me too'}</button>
        <button className="e-btn" onClick={() => setSheet('evidence')}><Icon name="evidence" size={18} />Proof</button>
        {!detail && <button className="e-btn pri" onClick={() => setSheet('solve')}><Icon name="bolt" size={18} />Solve</button>}
      </div>
      <div className="e-pf">
        <button onClick={() => setSheet('sources')}><Icon name="evidence" size={18} />Sources</button>
        <button onClick={() => setSheet('sources')}><Icon name="edit" size={18} />Fix</button>
        {p.source?.url && /^https:\/\//.test(p.source.url) && <a href={p.source.url} target="_blank" rel="noopener noreferrer" className="e-pfa"><Icon name="link" size={18} />Original</a>}
        <button onClick={() => saveMe(p.id, { ...loadMe(p.id), saved: !mine.saved })} style={{ marginLeft: 'auto', color: mine.saved ? 'var(--color-accent)' : undefined }} aria-pressed={mine.saved}><Icon name="bookmark" size={18} fill={mine.saved} />{mine.saved ? 'Saved' : 'Save'}</button>
      </div>

      </>)}

      {sheet === 'solve' && <SolveSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'evidence' && <EvidenceSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'sources' && <SourcesSheet p={p} ev={ev} origin={origin} onClose={() => setSheet(null)} />}
    </article>
  );
}
