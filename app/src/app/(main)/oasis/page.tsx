'use client';
import Link from 'next/link';
import { BIZ_LABELS } from '@/brain/kind';
import { OasisMark } from '@/solve/OasisMark';
import { Icon } from '@/ui/Icon';

const DOES: Array<[string, string]> = [
  ['Plans the cheapest fix', 'Who has the problem, the first fix you can do by hand, a name, a price to test, the message for five people and your first week.'],
  ['Knows your numbers', 'Ask “how am I doing?”. Oasis reads your own counts: who said yes, what sold, what is left after costs.'],
  ['Writes the words', 'Test message, sale message, poster, follow-up. Copy them and send from your own WhatsApp.'],
  ['Remembers you', 'Tell it your budget, your market, your goal. It uses them in every answer. You can erase them any time.'],
];

const KEEPS: Array<[string, string]> = [
  ['Checked before you see it', 'Every plan is checked for a sensible price, short words and no promises. Thirty real problems from Rwanda are tested on every change.'],
  ['Never acts for you', 'Oasis offers a button. Nothing changes, nothing is sent and no money moves until you tap.'],
  ['Your data stays with you', 'Your projects and notes stay on your phone. Only public words go to the AI. Never phone numbers.'],
  ['Honest about limits', 'Oasis can be wrong. It says what it does not know and points to where it read it.'],
];

/** Introducing Oasis: what it does and how it behaves. Quiet editorial page on Oasis paper. */
export default function AboutOasis() {
  return (
    <article className="oa-page">
      <header className="oi-top">
        <Link href="/" className="px-back" aria-label="Back to Home"><Icon name="back" size={22} /></Link>
      </header>
      <section className="oi-hero">
        <OasisMark size={88} />
        <p className="oi-eyebrow">Introducing</p>
        <h1 className="oi-h">Oasis</h1>
        <p className="oi-lede">A calm coach that takes you from a problem to a first sale, or a fixed street, one step at a time.</p>
        <button type="button" className="oi-cta" onClick={() => window.dispatchEvent(new Event('echo:oasis'))}>Ask Oasis<Icon name="arrow" size={18} /></button>
      </section>

      <section className="oi-sec" aria-labelledby="oi-do">
        <h2 id="oi-do" className="oi-h2">What it does</h2>
        <ol className="oi-list">{DOES.map(([t, d], i) => <li key={t}><span className="oi-n">{String(i + 1).padStart(2, '0')}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
      </section>

      <section className="oi-sec" aria-labelledby="oi-kind">
        <h2 id="oi-kind" className="oi-h2">Every idea is different</h2>
        <p className="oi-p">Oasis fits the plan to the kind of idea: a lunch stall tests with tomorrow’s orders, a farm with kilos and pick-up, a class with one small group.</p>
        <ul className="oi-kinds">{BIZ_LABELS.map((k) => <li key={k}>{k}</li>)}</ul>
      </section>

      <section className="oi-sec" aria-labelledby="oi-keep">
        <h2 id="oi-keep" className="oi-h2">How it behaves</h2>
        <ol className="oi-list">{KEEPS.map(([t, d], i) => <li key={t}><span className="oi-n">{String(i + 1).padStart(2, '0')}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
      </section>

      <footer className="oi-foot">
        <p>Oasis is AI and can be wrong. Check with real people before you act.</p>
        <Link href="/settings/oasis">Oasis memory</Link>
      </footer>
    </article>
  );
}
