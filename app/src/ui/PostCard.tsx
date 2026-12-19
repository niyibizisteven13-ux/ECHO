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

const FREQ_TXT = { daily: 'Reported daily', weekly: 'Reported weekly', monthly: 'Reported monthly', rare: 'Reported rarely', unknown: 'Not yet known' } as const;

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
          <b>{originText(origin, ev)}</b>
          <small>{[p.area, p.anon ? 'Identity protected' : null, time || null].filter(Boolean).join(' · ')}</small>
        </div>
        {p.sample && <span className="e-pill">Sample</span>}
        {community && eo === 'community' && <span className="e-pill am">Unconfirmed</span>}
      </div>

      <Link href={'/post/' + p.id} className="e-vis" aria-label={'Open ' + p.title} tabIndex={detail ? -1 : 0}>
        <PostVisual id={p.id} category={p.category} />
        <span className="e-vt"><span className="e-pill">{CATEGORIES.find((c) => c.id === p.category)?.label ?? 'Problem'}</span></span>
      </Link>

      <div className="e-pb">
        <h2>{detail ? p.title : <Link href={'/post/' + p.id}>{p.title}</Link>}</h2>
        {p.quote && <blockquote className="e-q">“{p.quote}”</blockquote>}
        {!p.quote && p.body && <p className="e-p" style={{ marginTop: 8 }}>{p.body}</p>}
        {p.source && <p className="e-src">Source: {p.source.name}</p>}
      </div>

      <section className="e-an" aria-label="Echo analysis">
        <div className="e-anh"><span className="e-h2"><Icon name="spark" size={16} />Echo analysis</span><span className="e-pill ac">{status}</span></div>
        <dl className="e-rows">
          <div className="e-row"><dt>Affected group</dt><dd>{who(p)}</dd></div>
          <div className="e-row"><dt>Frequency</dt><dd>{FREQ_TXT[ev.frequency]}</dd></div>
          <div className="e-row"><dt>Current alternative</dt><dd className={ev.alternative ? '' : 'dim'}>{ev.alternative ?? 'Not yet known'}</dd></div>
          <div className="e-row"><dt>Financial loss</dt><dd className="dim">{ev.lossVerified ? 'Verified' : 'Not verified'}</dd></div>
        </dl>
        <div className="e-conf">
          <div><b>{ev.affected}</b><span>affected confirmed</span></div>
          <div><b>{ev.interviews}</b><span>interviews done</span></div>
          <div><b>{ev.wouldPay}</b><span>would pay</span></div>
        </div>
        <Meters conf={conf} biz={biz} sol={solv} />
      </section>

      {stop.stop && <div className="e-banner stop" role="note"><b>Echo suggests stopping.</b> {stop.reason}</div>}

      <div className="e-act">
        <button className={'e-btn' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} onClick={toggle}><Icon name="metoo" size={18} />{mine.experienced ? 'Counted' : 'I experience this'}</button>
        <button className="e-btn" onClick={() => setSheet('evidence')}><Icon name="evidence" size={18} />Add evidence</button>
        {!detail && <button className="e-btn pri" onClick={() => setSheet('solve')}><Icon name="bolt" size={18} />Solve this</button>}
      </div>
      <div className="e-pf">
        <button onClick={() => setSheet('sources')}>Sources</button>
        <button onClick={() => setSheet('sources')}>Corrections</button>
        {p.source?.url && /^https:\/\//.test(p.source.url) && <a href={p.source.url} target="_blank" rel="noopener noreferrer" style={{ padding: '6px 0', fontWeight: 600 }}>View original</a>}
        <button onClick={() => saveMe(p.id, { ...loadMe(p.id), saved: !mine.saved })} style={{ marginLeft: 'auto', color: mine.saved ? 'var(--ac)' : undefined }} aria-pressed={mine.saved}>{mine.saved ? 'Saved' : 'Save'}</button>
      </div>

      {sheet === 'solve' && <SolveSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'evidence' && <EvidenceSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'sources' && <SourcesSheet p={p} ev={ev} origin={origin} onClose={() => setSheet(null)} />}
    </article>
  );
}
