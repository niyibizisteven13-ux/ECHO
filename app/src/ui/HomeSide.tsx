'use client';
import Link from 'next/link';
import { Verified } from './Verified';
import { Glyph } from './Glyph';
import { useAccount, useMineAll, useProblems } from './hooks';
import { useContributors } from './useCommunity';
import { evidenceFor, strength } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';

const initials = (n: string) => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();

/** Laptop only, like Instagram's right column: you, helpers to know (verified first), and small links. */
export function HomeSide() {
  const account = useAccount();
  const posts = useProblems();
  const mine = useMineAll(posts);
  const top = [...posts].sort((a, b) => strength(b, mine(b.id)) - strength(a, mine(a.id))).slice(0, 4);
  const people = [...useContributors()].sort((a, b) => Number(b.verified) - Number(a.verified)).slice(0, 5);
  return (
    <aside className="hs" aria-label="For you">
      <div className="hs-me">
        <span className="e-av hs-av" aria-hidden="true">{account ? initials(account.name) : '?'}</span>
        <div className="hs-who"><b>{account ? account.name : 'Welcome to Tornship'}</b><small>{account ? 'Your profile' : 'Post problems, solve them'}</small></div>
        <Link href={account ? '/you' : '/join'} className="hs-link">{account ? 'View' : 'Join'}</Link>
      </div>
      {top.length > 0 && (<>
        <div className="hs-h"><h2>Top problems</h2><Link href="/discover" className="hs-all">See all</Link></div>
        <ol className="hs-list">
          {top.map((p) => (
            <li key={p.id}>
              <Link href={'/post/' + p.id} className="hs-me hs-post">
                <span className="e-av hs-av sm" aria-hidden="true"><Glyph e={CAT_EMOJI[p.category as keyof typeof CAT_EMOJI] ?? '📌'} size={20} /></span>
                <div className="hs-who"><b>{p.title}</b><small>{evidenceFor(p, mine(p.id)).affected} said me too{p.area ? ' · ' + p.area : ''}</small></div>
              </Link>
            </li>
          ))}
        </ol>
      </>)}
      {people.length > 0 && (<>
        <div className="hs-h"><h2>Helpers for you</h2><Link href="/discover?show=people" className="hs-all">See all</Link></div>
        <ul className="hs-list">
          {people.map((c) => (
            <li key={c.id} className="hs-me">
              <span className="e-av hs-av sm" aria-hidden="true">{initials(c.name)}</span>
              <div className="hs-who"><b>{c.name}{c.verified && <Verified size={14} />}</b><small>{[c.headline, c.sample ? 'Sample' : ''].filter(Boolean).join(' · ')}</small></div>
            </li>
          ))}
        </ul>
      </>)}
      <nav className="hs-foot" aria-label="About Tornship">
        <Link href="/pro">Become Pro</Link><Link href="/settings">Settings</Link><Link href="/rules">Rules</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link>
        <p>Tornship 2026 · Made in Rwanda</p>
      </nav>
    </aside>
  );
}
