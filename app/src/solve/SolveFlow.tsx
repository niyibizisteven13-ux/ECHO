'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Kit, Problem } from '@/brain/types';
import type { Coach } from '@/brain/coach';
import { OasisMark } from './OasisMark';
import {
  CHIP, COLOR, ONE, RES, acceptKit, back, choose, coachContext, decideTest, did, initState, isLast, kind, money, next, noReplies, pct, phase, testResult,
  realityLabel, realityScore, sum, type Outcome, type Pay, type SolveState,
} from './engine';

const KEY = (id: string) => `echo:solve:${id}`;
const WA = (t: string) => 'https://wa.me/?text=' + encodeURIComponent(t);

function RingX({ pct }: { pct: number }) {
  const C = 113.1;
  return (
    <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="none" stroke="#ffffff30" strokeWidth="3" />
      <circle className="ring" cx="22" cy="22" r="18" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 22 22)" />
      <path d="M16 16 28 28M28 16 16 28" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function Say({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="say">
      <small>SAY THIS</small>
      <p>{text}</p>
      <button type="button" className="cp" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); } catch { /* ignore */ } }}>{ok ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

function Seats({ talks }: { talks: Pay[] }) {
  return (
    <div className="seats">
      {[0, 1, 2, 3, 4].map((i) => talks[i]
        ? <div key={i} className={`seat filled ${talks[i]}`}><span>{({ yes: '✓', maybe: '?', no: '✕' })[talks[i]]}</span><small>{i + 1}</small></div>
        : <div key={i} className="seat"><span>+</span><small>{i + 1}</small></div>)}
    </div>
  );
}

function KitRow({ a, b }: { a: string; b?: string }) {
  return b ? <div className="kitr"><small>{a}</small><p>{b}</p></div> : null;
}

function KitView({ k }: { k: Kit }) {
  const R = KitRow;
  return (
    <div className="kit">
      <R a="WHO HAS IT" b={k.who + (k.cope ? ' · ' + k.cope : '')} />
      <R a="WHAT TO DO" b={k.idea.title + (k.idea.how ? '. ' + k.idea.how : '')} />
      <R a="NAME" b={k.name} />
      {k.price ? <R a="PRICE (A GUESS)" b={`${money(k.price)} each` + (k.cost ? ` · costs you ${money(k.cost)}` : '')} /> : null}
      <R a="FIRST WEEK" b={k.week.join('\n')} />
      <R a="YOU EARN" b={k.earn} />
      <R a="WATCH OUT" b={k.risk} />
    </div>
  );
}

function CoachSheet({ coach, busy, onClose }: { coach: Coach | null; busy: boolean; onClose: () => void }) {
  return (
    <div className="csheet" role="dialog" aria-modal="true" aria-label="Oasis coach" onClick={onClose}>
      <div className="cpanel" onClick={(e) => e.stopPropagation()}>
        <div className="chead"><OasisMark size={30} /><b>Oasis coach</b><button type="button" className="cclose" aria-label="Close coach" onClick={onClose}>×</button></div>
        {!coach ? <p className="cbusy">{busy ? 'Thinking about your step…' : 'Could not reach Oasis. Try again.'}</p> : (<>
          <p className="csum">{coach.summary}</p>
          <small>DO THIS WEEK</small>
          <ol className="cacts">{coach.actions.map((a, i) => <li key={i}>{a}</li>)}</ol>
          {coach.risk && <><small>WATCH OUT</small><p>{coach.risk}</p></>}
          {coach.ask && <><small>ANSWER NEXT</small><p className="cask">{coach.ask}</p></>}
          <p className="cnote">{coach.fallback ? 'Starter advice from Echo. ' : ''}{coach.note}</p>
        </>)}
      </div>
    </div>
  );
}

export function SolveFlow({ problem, id, onClose }: { problem: Problem; id: string; onClose: () => void }) {
  const [s, setS] = useState<SolveState | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const asked = useRef(false);

  useEffect(() => {
    let st: SolveState | null = null;
    try { const raw = localStorage.getItem(KEY(id)); if (raw) st = JSON.parse(raw); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS(st ?? initState(problem));
  }, [id, problem]);

  useEffect(() => { if (s) { try { localStorage.setItem(KEY(id), JSON.stringify(s)); } catch { /* ignore */ } } }, [s, id]);

  const set = useCallback((f: (x: SolveState) => SolveState) => setS((x) => (x ? f(x) : x)), []);
  const k = s ? kind(s) : 'auto';
  const needKit = !!s && k === 'auto' && !s.kit;

  const [kit, setKit] = useState<Kit | null>(null);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachBusy, setCoachBusy] = useState(false);
  const askCoach = () => {
    if (!s) return;
    setCoach(null); setCoachOpen(true); setCoachBusy(true);
    fetch('/api/oasis/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ problem, context: coachContext(s, problem) }) })
      .then((r) => r.json()).then((j) => setCoach((j.coach as Coach) ?? null)).catch(() => setCoach(null)).finally(() => setCoachBusy(false));
  };
  useEffect(() => {
    if (!needKit || asked.current) return;
    asked.current = true;
    setBusy(true);
    fetch('/api/oasis/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(problem) })
      .then((r) => r.json()).then((j) => setKit(j.kit as Kit)).catch(() => setKit(null)).finally(() => setBusy(false));
  }, [needKit, problem]);

  if (!s) return null;
  const ph = phase(s);
  const last = isLast(s);
  const v = s.venture;
  const sugg = v.price || 1000;
  const sold = sum(s.sales), spent = sum(s.expenses), left = sold - spent;
  const say = s.kit?.say ?? `I want to fix this: ${problem.title}. Do you have this problem too? Reply YES or NO.`;
  const q10 = `Would you pay ${v.price ? money(v.price) : 'a small amount'} for this? ${problem.title}\nReply YES or NO, and why.`;
  const help = <button type="button" className="otip" onClick={askCoach}><OasisMark size={22} /><span>Stuck? Ask Oasis</span><b>›</b></button>;
  const move = (t = 'Your next move') => <span className="move"><OasisMark size={18} />{t}</span>;
  const H = (t: string, mid = false) => <h1 className={'big' + (mid ? ' mid' : '')}>{t}</h1>;
  const SUB = (t: string, dim = false) => <p className={'sub' + (dim ? ' dim' : '')}>{t}</p>;
  const btn = (t: string, f: () => void, on = false) => <button type="button" className={'scbtn' + (on ? ' on' : '')} onClick={f}>{t}</button>;
  const waLink = (t: string) => <a className="scbtn" href={WA(t)} target="_blank" rel="noopener noreferrer">💬 Send on WhatsApp</a>;
  const addPay = (p: Pay) => set((x) => ({ ...x, talks: [...x.talks, p] }));

  let label = 'Next';
  let soft = false;
  let primary: (() => void) | null = null;
  let body: React.ReactNode = null;

  const resView = () => {
    const r = RES[k];
    if (!r) return null;
    return (<>
      <span className="move done">✓ Done</span>{H('What happened?')}{SUB(r.q)}
      <div className="sgrid">{r.options.map(([o, e, l]) => (
        <button key={o} type="button" className="stile" onClick={() => set((x) => choose(x, o as Outcome))}><span className="se">{e}</span><b>{l}</b></button>))}</div>
    </>);
  };

  if (!ONE.has(k) && ph === 'res') { body = resView(); label = 'Skip'; soft = true; }
  else if (!ONE.has(k)) { label = '✓ I did it'; primary = () => set(did); }

  if (k === 'auto') {
    const K = s.kit ?? kit;
    if (!K) { soft = true; label = 'Wait'; body = <>{move('Oasis plan')}{H('Building your plan…')}{SUB(busy ? 'Reading the problem. Finding who has it and what to build.' : 'Could not reach Oasis. Try again.')}<div className="kitwait"><OasisMark size={72} /></div></>; }
    else { label = 'Start with this'; primary = () => set((x) => acceptKit(x, K)); body = <>{move('Oasis plan')}{H('Here is your plan.')}{SUB(K.fallback ? 'A starter plan. Oasis was not available.' : 'Oasis read your problem and built this. You can change anything later.')}<KitView k={K} />{SUB('AI can be wrong. People will tell you the truth in the next steps.', true)}</>; }
  }
  if (!body && (k === 'test' || k === 'test2')) {
    const two = k === 'test2', r = testResult(s, two);
    label = r === 'wait' ? 'No replies yet' : 'See result';
    soft = r === 'wait';
    primary = () => set((x) => (r === 'wait' ? noReplies(x) : decideTest(x)));
    body = <>{move()}{H(two ? 'Ask 5 more people.' : 'Send this to 5 people.')}{SUB(two ? 'Same message, new people. Tap each answer.' : 'Then tap each answer you get. Echo decides for you.')}<Say text={say} /><div className="scbtns">{waLink(say)}</div><Seats talks={s.talks} />{SUB('Tap what each person said:', true)}<div className="payrow">{([['yes', '😍', 'Yes'], ['maybe', '🤔', 'Maybe'], ['no', '🙅', 'No']] as const).map(([p, e, l]) => <button key={p} type="button" className={'payb ' + p} onClick={() => addPay(p)}><span>{e}</span><b>{l}</b></button>)}</div>{help}</>;
  }
  if (!body && k === 'build') {
    label = 'It is ready';
    const bp = `Build the first version of this for me. Problem: ${problem.title}. The fix: ${s.kit ? s.kit.idea.title + '. ' + s.kit.idea.how : 'start small by hand'}. Name: ${v.name || 'pick one'}. Price: ${v.price ? money(v.price) : 'none'}. Make a one-page order site (a single HTML file), a WhatsApp catalog message and a simple sales sheet. Keep everything simple, in English. Ask me before you publish or send anything.`;
    body = <>{move()}{H('Let Claude build it.')}{SUB('Copy this to Claude. It builds the page, the message and the sheet for you.')}<Say text={bp} /><div className="scbtns"><a className="scbtn on" href={'https://claude.ai/new?q=' + encodeURIComponent(bp)} target="_blank" rel="noopener noreferrer">✨ Open in Claude</a></div>{SUB('Using Claude Code? Install the Echo plugin and run /echo-build.', true)}{help}</>;
  }
  if (!body && (k === 'share' || k === 'share2')) {
    const two = k === 'share2';
    body = <>{move()}{H(two ? 'Post it in one more group.' : 'Send this to 5 people who have it.')}{SUB(two ? 'A market, school, church or village WhatsApp group.' : 'A WhatsApp message is enough.')}<Say text={say} /><div className="scbtns">{waLink(say)}</div>{help}</>;
  }
  if (!body && k === 'rethink') body = <>{move()}{H('Ask 3 people: what is the real problem?')}{SUB('Listen. Do not defend your idea.')}<Say text="What is the hardest part of this for you?" />{help}</>;
  if (!body && (k === 'talk' || k === 'talk2')) {
    const two = k === 'talk2';
    body = <>{move()}{H(two ? 'Ask 5 more people.' : 'Talk to 5 people.')}{SUB(two ? 'New question: how much do you spend on this each week?' : 'Ask both questions. Do not pitch yet.')}<Say text={two ? 'How much do you spend on this each week?' : '1. What do you do about this today? 2. Would you pay to fix it?'} /><Seats talks={s.talks} />{SUB('After each talk, tap what they said:', true)}<div className="payrow">{([['yes', '😍', 'Yes'], ['maybe', '🤔', 'Maybe'], ['no', '🙅', 'No']] as const).map(([p, e, l]) => <button key={p} type="button" className={'payb ' + p} onClick={() => addPay(p)}><span>{e}</span><b>{l}</b></button>)}</div>{help}</>;
  }
  if (!body && k === 'pivot') body = <>{move()}{H('Pause. This may not be worth fixing yet.')}{SUB('Ask a few more people what they would pay for instead.')}{help}</>;
  if (!body && k === 'verdict') {
    const sc = realityScore(s), lab = realityLabel(sc);
    label = 'Plan the fix';
    body = <><div className="huge">{sc}</div><div className="cbar big2"><i style={{ width: sc + '%' }} /></div>{H(`${lab.emoji} ${lab.text}`, true)}{SUB(lab.weak ? 'Not sure yet. Talk to a few more people first.' : 'Enough to start fixing it.', true)}{lab.weak && <div className="scbtns">{btn('👂 Talk to more people', () => set((x) => { const n = structuredClone(x); const i = n.plan.indexOf('talk'); if (i >= 0) { n.ph.talk = 'do'; n.pi = i; } else { n.plan.splice(n.pi, 0, 'talk2'); } return n; }), true)}</div>}</>;
  }
  if (!body && k === 'ask10') {
    body = <>{move()}{H('Ask 10 people: would you pay?')}{SUB('Not friends only. People who have the problem.')}<Say text={q10} /><div className="huge sm">{s.yes10}/10</div><div className="cbar big2"><i style={{ width: Math.min(100, s.yes10 * 10) + '%' }} /></div><div className="scbtns">{waLink(q10)}{btn('😍 Someone said yes', () => set((x) => ({ ...x, yes10: Math.min(10, x.yes10 + 1) })), true)}</div>{help}</>;
  }
  if (!body && k === 'need') {
    label = 'I have them';
    const total = sum(s.needs.map((n) => n.cost));
    body = <>{move()}{H('Get your first things.')}{SUB('Only what the first version needs. Tap × to remove.')}{total > 0 && <div className="huge sm">{money(total)}</div>}
      <div className="nchips">{s.needs.map((n, i) => <span key={i} className="nchip"><span className="nt">{n.label}{n.cost ? ' · ' + money(n.cost) : ''}</span><button type="button" className="nx" aria-label="Remove" onClick={() => set((x) => ({ ...x, needs: x.needs.filter((_, j) => j !== i) }))}>×</button></span>)}</div>
      <form className="comp" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t.length < 2) return; const m = t.match(/^(.*?)[\s,]+(\d[\d,]*)$/); const l = (m ? m[1] : t).trim(), c = m ? +m[2].replace(/,/g, '') : 0; set((x) => ({ ...x, needs: [...x.needs, { label: l.slice(0, 60), cost: Math.min(c, 999999999) }] })); setDraft(''); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Another item, then price" maxLength={80} /><button type="submit" aria-label="Add">›</button></form>{help}</>;
  }
  if (!body && k === 'try') {
    body = <>{move()}{H('Let 3 people try it today.')}{SUB('Watch them use it. Do not explain.')}<div className="huge sm">{s.tried}/3</div><div className="cbar big2"><i style={{ width: Math.min(100, Math.round(100 * s.tried / 3)) + '%' }} /></div><div className="scbtns">{btn('✓ It works for someone', () => set((x) => ({ ...x, tried: x.tried + 1 })), true)}</div>{help}</>;
  }
  if (!body && k === 'fixfirst') body = <>{move()}{H('Fix what confused them.')}{SUB('Write it down. Fix it. Try again with 3 new people.')}{help}</>;
  if (!body && k === 'price') {
    label = 'Next';
    body = <>{move()}{H(`Charge ${money(sugg)}.`)}{SUB('A simple first price. Change it any time.')}{v.price ? SUB(`Your price: ${money(v.price)}` + (v.cost ? ` · you keep ${money(v.price - v.cost)}` : '')) : null}
      <div className="scbtns">{btn(v.price === sugg ? '✓ Price set' : `Use ${money(sugg)}`, () => set((x) => ({ ...x, venture: { ...x.venture, price: sugg } })), v.price !== sugg)}</div>
      <div className="vrow">{[500, 1000, 2000, 5000, 10000].map((a) => <button key={a} type="button" className={'vchip' + (v.price === a ? ' on' : '')} onClick={() => set((x) => ({ ...x, venture: { ...x.venture, price: a } }))}>{money(a)}</button>)}</div>{help}</>;
  }
  if (!body && (k === 'sell' || k === 'sell2')) {
    const two = k === 'sell2', t = `Now open: ${v.name || problem.title}${v.price ? ' · ' + money(v.price) : ''}. Reply to order.`;
    body = <>{move()}{H(two ? 'Give 3 people a free try.' : 'Make your first sale today.')}{SUB(two ? 'Then ask each: why would you not buy?' : 'Tell 10 people. Say the price.')}<Say text={t} /><div className="huge sm">{s.sales.length}</div>{SUB(s.sales.length === 1 ? 'sale so far' : 'sales so far')}<div className="scbtns">{waLink(t)}{btn(v.price ? `＋ 1 sale · ${money(v.price)}` : '＋ 1 sale', () => set((x) => ({ ...x, sales: [...x.sales, x.venture.price || 0] })), true)}</div>{help}</>;
  }
  if (!body && k === 'earn') {
    body = <>{move()}{H(left < 0 ? 'You spend more than you earn.' : 'Check your money.')}<div className={'huge sm' + (left < 0 ? ' bad' : '')}>{(left < 0 ? '−' : '') + money(Math.abs(left))}</div>{SUB(`left · in ${money(sold)} · out ${money(spent)}`)}{SUB(left < 0 ? 'Raise the price or cut a cost.' : 'Keep this above zero every month.', true)}<div className="scbtns">{btn(v.cost ? `＋ Expense · ${money(v.cost)}` : '＋ Expense 500', () => set((x) => ({ ...x, expenses: [...x.expenses, x.venture.cost || 500] })))}</div>{help}</>;
  }
  if (!body && k === 'fix') {
    body = <>{move()}{H('Ask each customer: what should we fix?')}{SUB('Write down every answer.')}<Say text="What is the one thing we should fix?" />{s.improvements.length > 0 && <div className="nchips col">{s.improvements.slice(0, 5).map((t, i) => <span key={i} className="nchip"><span className="nt">🔧 {t}</span></span>)}</div>}
      <form className="comp" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t.length < 4) return; set((x) => ({ ...x, improvements: [...x.improvements, t.slice(0, 120)] })); setDraft(''); }}><input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add what they said" maxLength={120} /><button type="submit" aria-label="Add">›</button></form>{help}</>;
  }
  if (!body && k === 'grow') {
    label = 'Done';
    body = <>{move()}{H('Ask each customer to bring one more.')}{SUB(`You have ${s.sales.length} ${s.sales.length === 1 ? 'sale' : 'sales'} and ${money(sold)} in.`)}{SUB('Set a goal for next month and keep a weekly rhythm.', true)}{help}</>;
  }
  if (!body && !ONE.has(k) && ph === 'do') body = <>{move()}{H('Next step')}</>;
  if (k !== 'auto' && ONE.has(k) && !primary) soft = false;

  const onNext = () => { if (primary) { primary(); return; } if (last) { onClose(); return; } set(next); };
  const showBack = s.pi > 0 || ph === 'res';
  const skipLabel = ph === 'res' || (ONE.has(k) && soft);

  return (
    <div className="solve" style={{ ['--sc' as string]: COLOR[k] }}>
      <div className="stage"><div className="scn" key={k + ph + s.pi}><div className="scin">
        <span className="scchip">{CHIP[k]}{s.pi === 0 ? ` · ${s.plan.length} steps` : ''}</span>
        {body}
      </div></div></div>
      <div className="sctop">
        <button type="button" className="scx" aria-label={`Close, ${pct(s)}% done`} onClick={onClose}><RingX pct={pct(s)} /></button>
        <div className="scseg">{s.plan.map((_, i) => <button key={i} type="button" aria-label={`Step ${i + 1}`} className={i < s.pi ? 'd' : i === s.pi ? 'n' : ''} onClick={() => set((x) => ({ ...x, pi: i }))} />)}</div>
        <span className="scai"><OasisMark size={30} /></span>
      </div>
      {coachOpen && <CoachSheet coach={coach} busy={coachBusy} onClose={() => setCoachOpen(false)} />}
      <div className="scfoot">
        {showBack ? <button type="button" className="scback" aria-label="Back" onClick={() => set(back)}>‹</button> : <span />}
        <button type="button" className={'scnext' + (soft || skipLabel ? ' soft' : '')} onClick={onNext} disabled={k === 'auto' && !s.kit && !kit}>{label}{!primary && !last ? <span className="scar">›</span> : null}</button>
      </div>
    </div>
  );
}
