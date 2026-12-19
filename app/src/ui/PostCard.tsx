'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { effectiveOrigin, originText, ORIGIN_LABEL } from '@/evidence/score';
import { useLocal } from '@/lib/bus';
import { loadOffers, OFFER_LABEL, PITCH_WARNING } from '@/lib/offers';
import { CATEGORIES, loadMe, saveMe, type StoredProblem } from '@/lib/problems';
import { OasisMark } from '@/solve/OasisMark';
import { Art } from './Art';
import { Gauge } from './Gauge';
import { Icon } from './Icon';
import { BackSheet, EvidenceSheet, SolveSheet, SourcesSheet, TickSheet, who } from './sheets';
import { Tick } from './Tick';
import { ago, usePost } from './usePost';

const FREQ_TXT = { daily: 'Reported daily', weekly: 'Reported weekly', monthly: 'Reported monthly', rare: 'Reported rarely', unknown: 'Not yet known' } as const;

/** Who the post is from, and whether that source carries the blue tick. */
export function identity(p: StoredProblem): { name: string; tick: boolean; official: boolean } {
  switch (p.origin) {
    case 'update': return { name: 'Echo', tick: true, official: true };
    case 'organization': return { name: p.source?.name ?? 'Organization', tick: true, official: false };
    case 'journalism': case 'research': case 'social': return { name: p.source?.name ?? 'Public source', tick: p.origin !== 'social', official: false };
    case 'community': return { name: 'Community report', tick: false, official: false };
    default: return { name: p.anon ? 'Anonymous' : 'Affected person', tick: false, official: false };
  }
}

export function PostCard({ p, detail = false }: { p: StoredProblem; detail?: boolean }) {
  const { mine, ev, origin, conf, biz, solv, status, stop } = usePost(p);
  const [sheet, setSheet] = useState<'solve' | 'back' | 'evidence' | 'sources' | 'tick' | null>(null);
  const offers = useLocal(() => loadOffers(p.id), [], [p.id]);
  const [more, setMore] = useState(false);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState('');
  const last = useRef(0);
  const id = identity(p);
  const eo = effectiveOrigin(origin, ev);
  const verifiedProblem = conf >= 70;
  const cat = CATEGORIES.find((c) => c.id === p.category)?.label ?? 'Problem';

  const confirm = () => { if (!mine.experienced) saveMe(p.id, { ...loadMe(p.id), experienced: true }); setBurst((n) => n + 1); };
  const tap = (e: React.MouseEvent) => {
    const now = Date.now();
    if (now - last.current < 320) { e.preventDefault(); confirm(); last.current = 0; } else last.current = now;
  };
  const toggle = () => saveMe(p.id, { ...loadMe(p.id), experienced: !mine.experienced });
  const share = async () => {
    const url = location.origin + '/post/' + p.id;
    try { if (navigator.share) await navigator.share({ title: p.title, url }); else { await navigator.clipboard.writeText(url); setToast('Link copied'); setTimeout(() => setToast(''), 1800); } } catch { /* cancelled */ }
  };
  const time = ago(p.at);

  return (
    <article className="e-post" aria-label={p.title}>
      <div className="e-ph">
        <span className={'e-ring2' + (id.official ? ' off' : '')} aria-hidden="true"><span className="in">{id.official ? <OasisMark size={22} /> : <Icon name="user" size={20} />}</span></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{id.name}{id.tick && <button className="e-tk" onClick={() => setSheet('tick')} aria-label="What the blue tick means"><Tick size={16} /></button>}</b>
          <small>{[origin === 'direct' || origin === 'community' || origin === 'update' ? originText(origin, ev) : ORIGIN_LABEL[origin], p.area, time || null].filter(Boolean).join(' · ')}</small>
        </div>
        {p.sample && <span className="e-pill">Sample</span>}
      </div>

      <div className="e-art" onClick={tap} role="presentation">
        <Art id={p.id} category={p.category} />
        <div className="e-art-top"><span className="e-glass">{cat}</span>{eo === 'community' && <span className="e-glass am">Unconfirmed</span>}</div>
        <div className="e-art-bot">
          <h2>{detail ? p.title : <Link href={'/post/' + p.id}>{p.title}</Link>}</h2>
          {p.quote && <p className="q">“{p.quote}”</p>}
        </div>
        {burst > 0 && <span key={burst} className="e-burst" aria-hidden="true"><Icon name="metoo" size={92} /></span>}
      </div>

      <div className="e-ar">
        <button className={'e-ia' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} aria-label="I experience this" onClick={toggle}><Icon name="metoo" size={28} /></button>
        <button className="e-ia" aria-label="Add evidence" onClick={() => setSheet('evidence')}><Icon name="evidence" size={26} /></button>
        <button className="e-ia" aria-label="Share" onClick={share}><Icon name="link" size={26} /></button>
        <span style={{ flex: 1 }} />
        <button className={'e-ia' + (mine.saved ? ' on' : '')} aria-pressed={mine.saved} aria-label="Save" onClick={() => saveMe(p.id, { ...loadMe(p.id), saved: !mine.saved })}><Icon name="bookmark" size={26} fill={mine.saved} /></button>
      </div>

      <div className="e-pb">
        <p className="e-cnt"><b>{ev.affected} affected people confirmed</b> · {ev.interviews} interviews · {ev.wouldPay} would pay</p>
        {p.body && <p className="e-cap"><b>{id.name}</b> {p.body}</p>}
        {p.source && <p className="e-src">Source: {p.source.name}</p>}
      </div>

      {p.pitch && (
        <section className="e-pitch" aria-label="Pitch">
          <div className="e-anh"><span className="e-h2"><Icon name="money" size={16} />Pitch</span>{offers.length > 0 && <span className="e-pill">{offers.length} {offers.length === 1 ? 'offer' : 'offers'}</span>}</div>
          {p.pitch.ask > 0 && <p className="ask"><b>RWF {p.pitch.ask.toLocaleString('en-US')}</b> to start</p>}
          {p.pitch.uses.length > 0 && <ul>{p.pitch.uses.map((u) => <li key={u}>{u}</li>)}</ul>}
          <p className="nd">Needs: {p.pitch.needs.map((n) => OFFER_LABEL[n]).join(', ')}{p.pitch.proof ? ` · Proof: ${p.pitch.proof}` : ''}</p>
          <small>{PITCH_WARNING}</small>
        </section>
      )}

      <section className="e-an" aria-label="Echo analysis">
        <div className="e-anh">
          <span className="e-h2"><Icon name="spark" size={16} />Echo analysis</span>
          <span className="e-pill ac">{verifiedProblem && <Tick size={14} label="Verified problem" />}{status}</span>
        </div>
        <div className="e-gs">
          <Gauge value={conf} label="Problem confidence" color="var(--ac)" />
          <Gauge value={biz} label="Business potential" color="var(--bl)" />
          <Gauge value={solv} label="Solution evidence" color="var(--am)" />
        </div>
        {more && (
          <dl className="e-rows">
            <div className="e-row"><dt>Affected group</dt><dd>{who(p)}</dd></div>
            <div className="e-row"><dt>Frequency</dt><dd>{FREQ_TXT[ev.frequency]}</dd></div>
            <div className="e-row"><dt>Current alternative</dt><dd className={ev.alternative ? '' : 'dim'}>{ev.alternative ?? 'Not yet known'}</dd></div>
            <div className="e-row"><dt>Financial loss</dt><dd className="dim">{ev.lossVerified ? 'Verified' : 'Not verified'}</dd></div>
          </dl>
        )}
        <button className="e-more" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Hide details' : 'Show details'}</button>
      </section>

      {stop.stop && <div className="e-banner stop" role="note"><b>Echo suggests stopping.</b> {stop.reason}</div>}

      {!detail && (p.pitch
        ? <div className="e-cta two"><button className="e-solve" onClick={() => setSheet('back')}><Icon name="users" size={20} />Back this idea</button><button className="e-solve alt" onClick={() => setSheet('solve')}><Icon name="bolt" size={20} />Solve</button></div>
        : <div className="e-cta"><button className="e-solve" onClick={() => setSheet('solve')}><Icon name="bolt" size={20} />Solve this</button></div>)}
      <div className="e-pf">
        <button onClick={() => setSheet('sources')}>Sources</button>
        <button onClick={() => setSheet('sources')}>Corrections</button>
        {p.source?.url && /^https:\/\//.test(p.source.url) && <a href={p.source.url} target="_blank" rel="noopener noreferrer">View original</a>}
      </div>
      {toast && <div className="e-toast" role="status">{toast}</div>}

      {sheet === 'solve' && <SolveSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'evidence' && <EvidenceSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'sources' && <SourcesSheet p={p} ev={ev} origin={origin} onClose={() => setSheet(null)} />}
      {sheet === 'back' && <BackSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'tick' && <TickSheet onClose={() => setSheet(null)} />}
    </article>
  );
}
