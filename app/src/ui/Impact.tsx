'use client';
import { evidenceFor, loadMe, loadMine } from '@/lib/problems';
import { funnel, type Funnel } from '@/impact/funnel';
import { useLocal } from '@/lib/bus';
import { useActive } from './useCommunity';

const STEPS: Array<{ k: keyof Funnel; label: string; hint: string }> = [
  { k: 'posted', label: 'Posted', hint: 'Problems you shared' },
  { k: 'confirmed', label: 'Confirmed', hint: '5 or more people said me too' },
  { k: 'started', label: 'Solving', hint: 'Problems you started solving' },
  { k: 'tested', label: 'Tested', hint: 'Someone said yes to your test' },
  { k: 'solved', label: 'Solved', hint: 'First sale or fix done' },
];
const NONE: Funnel = { posted: 0, confirmed: 0, started: 0, tested: 0, solved: 0 };

/** On You: how far your problems got, from posted to solved. Counted on this phone only; nothing is sent anywhere. */
export function Impact() {
  const active = useActive();
  const f = useLocal(() => funnel(loadMine().map((p) => evidenceFor(p, loadMe(p.id))), active.map((a) => a.state)), NONE, [active]);
  if (!f.posted && !f.started) return null;
  return (
    <section className="im" aria-labelledby="im-h">
      <h2 id="im-h">Impact</h2>
      <ol className="im-steps">
        {STEPS.map((s) => (
          <li key={s.k} className={f[s.k] ? 'on' : ''} title={s.hint}>
            <b>{f[s.k]}</b><span>{s.label}</span>
          </li>
        ))}
      </ol>
      <p className="im-note">Counted on this phone only.</p>
    </section>
  );
}
