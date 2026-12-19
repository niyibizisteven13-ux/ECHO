'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocal } from '@/lib/bus';
import { loadTeam, saveTeam } from '@/contributors/data';
import { teamPlan } from '@/contributors/plan';
import type { StoredProblem } from '@/lib/problems';
import { Art } from '@/ui/Art';
import { Icon } from '@/ui/Icon';
import { askFor, autopilotLines } from './dashboard';
import { CHIP, kind, money, pct, sum, yesTalks, type SolveState } from './engine';

const ADVICE: Record<string, string> = {
  test: 'Ask five people who really have this problem. Their answers decide what happens next.',
  build: 'Keep the first version tiny: one page, one message, one way to order.',
  sell: 'A real sale is the only proof that matters. Say the price out loud.',
  grow: 'Ask every happy customer to bring one more.',
};

/** The project page behind "Solve this": where you stand, the one thing to do, the proof so far, and where to get help. */
export function Hub({ p, onRun }: { p: StoredProblem; onRun: () => void }) {
  const r = useRouter();
  const s = useLocal<SolveState | null>(() => {
    try { return JSON.parse(localStorage.getItem('echo:solve:' + p.id) || 'null'); } catch { return null; }
  }, null, [p.id]);
  const team = useLocal(() => loadTeam(p.id), null, [p.id]);
  if (!s) return null;

  const k = kind(s);
  const ask = askFor(s);
  const done = s.done;
  const progress = done ? 100 : pct(s);
  const sold = sum(s.sales), spent = sum(s.expenses);
  const yes = yesTalks(s);
  const plan = s.plan;
  const phrase = `I'm working on this problem with Echo: ${p.title}. So far ${s.talks.length} people asked, ${yes} said yes, ${s.sales.length} sales.`;
  const oasis = `Help me solve this problem step by step. Problem: ${p.title}. Where I am: ${CHIP[k].replace(/^\S+\s/, '')} step, ${s.talks.length} people asked, ${yes} said yes, ${s.sales.length} sales. What should I do next? Keep it simple, in English.`;
  const startTeam = () => {
    const cur = loadTeam(p.id);
    if (!cur || cur.mode !== 'team') saveTeam(p.id, teamPlan(p, 'team'));
    r.push('/team/' + p.id);
  };
  const tip = ADVICE[k.replace(/\d$/, '')] ?? ADVICE[s.plan.includes('sell') ? 'sell' : 'test'];

  return (
    <div className="h-wrap">
      <div className="h-hero">
        <div className="e-art"><Art id={p.id} category={p.category} /></div>
        <Link href="/solve" className="h-back" aria-label="Back to projects"><Icon name="back" size={20} /></Link>
        <div className="h-ring" style={{ ['--p' as string]: progress }} data-p={progress + '%'} />
        <div className="h-ttl"><small>YOUR PROJECT</small><h1>{p.title}</h1></div>
      </div>

      <section className="h-now">
        <span className="h-tag">{done ? 'ALL DONE' : 'YOUR MOVE TODAY'}</span>
        <h2>{ask.text}</h2>
        <p>{tip}</p>
        <button type="button" className="h-cta" onClick={onRun}>{ask.cta}<Icon name="chev" size={18} /></button>
      </section>

      <section className="h-proof" aria-label="Proof so far">
        <div><b>{s.talks.length}</b><small>people asked</small></div>
        <div><b>{yes}</b><small>said yes</small></div>
        <div><b>{s.sales.length}</b><small>{s.sales.length === 1 ? 'sale' : 'sales'}</small></div>
        <div><b>{sold || spent ? money(sold - spent).replace('RWF ', '') : '0'}</b><small>RWF left</small></div>
      </section>

      <h3 className="e-sectitle h-sec">Your journey</h3>
      <ol className="h-j">
        {plan.map((x, i) => {
          const st = done || i < s.pi ? 'd' : i === s.pi ? 'n' : '';
          return (
            <li key={i} className={st}>
              <span className="dot">{st === 'd' ? <Icon name="check" size={14} /> : i + 1}</span>
              <div><b>{CHIP[x].replace(/^\S+\s/, '')}</b><small>{st === 'd' ? 'Done' : st === 'n' ? 'You are here' : 'Next'}</small></div>
              {st === 'n' ? <button type="button" className="e-btn sm pri" onClick={onRun}>Open</button> : null}
            </li>
          );
        })}
      </ol>

      <h3 className="e-sectitle h-sec">Get help</h3>
      <div className="h-help">
        <a className="e-opt" href={'https://claude.ai/new?q=' + encodeURIComponent(oasis)} target="_blank" rel="noopener noreferrer">
          <span className="ic"><Icon name="spark" /></span>
          <span><b>Ask Oasis</b><small>Opens Claude with your problem and where you are.</small></span>
        </a>
        <button type="button" className="e-opt" onClick={startTeam}>
          <span className="ic"><Icon name="users" /></span>
          <span><b>{team?.mode === 'team' ? 'Open your contributor team' : 'Bring in a contributor team'}</b><small>Volunteers with the skills you lack. You approve first.</small></span>
        </button>
        <a className="e-opt" href={'https://wa.me/?text=' + encodeURIComponent(phrase)} target="_blank" rel="noopener noreferrer">
          <span className="ic"><Icon name="chat" /></span>
          <span><b>Share your progress</b><small>One WhatsApp message to people who can help.</small></span>
        </a>
      </div>

      <div className="h-auto">
        <small>ECHO DOES THIS FOR YOU</small>
        {autopilotLines(s).map((l) => <p key={l}>{l}</p>)}
      </div>
      <div className="h-pad" />
    </div>
  );
}
