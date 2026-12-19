'use client';
import Link from 'next/link';
import { loadMyProfile } from '@/contributors/data';
import { nextUp, type HelpRequest } from '@/help/flow';
import { rwf } from '@/help/money';
import { loadHelp } from '@/help/store';
import { useLocal } from '@/lib/bus';
import { Icon } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';

const LABEL: Record<HelpRequest['status'], string> = {
  asked: 'Set price', priced: 'Waiting for payment', paid: 'Do the work', delivered: 'Waiting to confirm', done: 'Paid out', declined: 'Cancelled', refunded: 'Refunded',
};

/** Helper desk (contributors.<domain>): requests sent to me, the ones waiting on me first. */
export default function Desk() {
  const me = useLocal(loadMyProfile, null);
  const list = useLocal(() => loadHelp().filter((r) => r.helperId === 'me'), [] as HelpRequest[]);
  if (!me) return (
    <main className="n-wrap j-wrap">
      <span className="j-ic" aria-hidden="true"><Icon name="handshake" size={64} /></span>
      <h1 className="n-title">Helper desk</h1>
      <Link href="/contributors" className="n-post"><Icon name="plus" size={20} />Join as helper</Link>
      <p className="n-note"><Icon name="money" size={16} />Set your price. Echo pays you when the work is confirmed.</p>
    </main>
  );
  const mine = [...list].sort((a, b) => Number(nextUp(b) === 'helper') - Number(nextUp(a) === 'helper') || b.updated - a.updated);
  const earned = list.filter((r) => r.status === 'done').reduce((s, r) => s + (r.payout ?? 0), 0);
  return (
    <main className="h-page">
      <header className="h-top">
        <Link href="/you" className="e-ibtn" aria-label="Back"><Icon name="back" size={22} /></Link>
        <h1>Helper desk</h1>
      </header>
      <p className="h-who">{me.name}{me.verified ? <Verified /> : ' · Not verified yet'}{earned > 0 && ` · Earned ${rwf(earned)} (practice)`}</p>
      {mine.length === 0 ? <div className="e-empty"><b>No requests yet</b>Solvers find you when they tap Solve, then Pay a helper.</div> : (
        <ul className="h-list" style={{ maxWidth: 'none', marginTop: 'var(--space-4)' }}>
          {mine.map((r) => (
            <li key={r.id}>
              <Link href={'/help/' + r.id} className="h-pick">
                <span className="h-av" aria-hidden="true"><Icon name={nextUp(r) === 'helper' ? 'bell' : 'clock'} size={20} /></span>
                <span><b>{r.title}</b><small>{LABEL[r.status]}{r.price ? ` · ${rwf(r.price)}` : ''}</small></span>
                <span className="h-go" aria-hidden="true"><Icon name="chev" size={20} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
