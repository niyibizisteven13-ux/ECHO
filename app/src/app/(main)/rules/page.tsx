import Link from 'next/link';
import { Icon } from '@/ui/Icon';

const RULES: Array<[string, string]> = [
  ['Real problems only', 'Post what you or people near you really face. Say when you saw it and it is not yours.'],
  ['No scams', 'Never ask for money first, promise prizes or guaranteed profit. Tornship blocks the clearest ones before they post.'],
  ['Keep private things private', 'No phone numbers, emails, home addresses, faces or ID cards of other people. Tornship stops numbers before they post.'],
  ['Respect people', 'No hate, bullying, threats or sexual content. Talk about the problem, not the person.'],
  ['Say where facts come from', 'Numbers and claims need a source or your own count. Pros are held to this the most.'],
  ['Ideas belong to who posted first', 'Tornship dates every post. If someone copies your idea, report it with your earlier post.'],
  ['Pro is earned', 'Nobody can buy or ask for Pro. Reports that reviewers uphold can remove it.'],
  ['Money only through Tornship', 'Paid help goes through Tornship, never by private deals. Until a payment company is connected it is practice only.'],
];

/** Community rules: short, numbered, the same ones reviewers use. */
export default function Rules() {
  return (
    <div className="rl px">
      <header className="px-top">
        <Link href="/" className="px-back" aria-label="Back to Home"><Icon name="back" size={22} /></Link>
        <span className="px-eyebrow">Community rules</span>
        <span aria-hidden="true" />
      </header>
      <section className="px-hero">
        <h1 className="px-h">Tornship is for solving problems together.</h1>
        <p className="px-sub">Three reports from different people hide a post at once until a reviewer decides. If your post is hidden, you can appeal once.</p>
      </section>
      <ol>{RULES.map(([t, d]) => <li key={t}><div><b>{t}</b><p>{d}</p></div></li>)}</ol>
    </div>
  );
}
