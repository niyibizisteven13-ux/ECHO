import Link from 'next/link';
import { LEGAL_VERSION, type Part } from '@/lib/legal';
import { Icon } from './Icon';

/** Terms and privacy: one quiet column, numbered parts, the date on top. */
export function Policy({ eyebrow, title, parts, other }: { eyebrow: string; title: string; parts: Part[]; other: { href: string; label: string } }) {
  return (
    <div className="rl px lg">
      <header className="px-top">
        <Link href="/settings" className="px-back" aria-label="Back to Settings"><Icon name="back" size={22} /></Link>
        <span className="px-eyebrow">{eyebrow}</span>
        <span aria-hidden="true" />
      </header>
      <section className="px-hero">
        <h1 className="px-h">{title}</h1>
        <p className="px-sub">Version of {LEGAL_VERSION}</p>
      </section>
      <ol>{parts.map((x) => <li key={x.h}><div><h2 className="lg-h">{x.h}</h2>{x.p.map((t) => <p key={t}>{t}</p>)}</div></li>)}</ol>
      <p className="lg-more"><Link href={other.href}>{other.label}</Link> · <Link href="/rules">Community rules</Link></p>
    </div>
  );
}
