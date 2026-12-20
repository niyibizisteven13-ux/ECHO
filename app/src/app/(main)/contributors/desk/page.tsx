'use client';
import Link from 'next/link';
import { nextUp, type HelpRequest } from '@/help/flow';
import { rwf } from '@/help/money';
import { loadHelp } from '@/help/store';
import { useLocal } from '@/lib/bus';
import { Icon } from '@/ui/Icon';
import { ProShell } from '@/pro/ProShell';

const LABEL: Record<HelpRequest['status'], string> = {
  asked: 'Set price', priced: 'Waiting for payment', paid: 'Do the work', delivered: 'Waiting to confirm', done: 'Paid out', declined: 'Cancelled', refunded: 'Refunded',
};

/** Pro dashboard, Help tab (contributors.<domain>): requests sent to me, the ones waiting on me first. */
export default function Desk() {
  const list = useLocal(() => loadHelp().filter((r) => r.helperId === 'me'), [] as HelpRequest[]);
  const mine = [...list].sort((a, b) => Number(nextUp(b) === 'helper') - Number(nextUp(a) === 'helper') || b.updated - a.updated);
  const earned = list.filter((r) => r.status === 'done').reduce((s, r) => s + (r.payout ?? 0), 0);
  return (
    <ProShell>
      <h2 className="pro-h">Helper desk{earned > 0 && <small> · Earned {rwf(earned)} (practice)</small>}</h2>
      {mine.length === 0 ? <div className="e-empty"><b>No requests yet</b>Solvers find you when they tap Solve, then Pay a helper.</div> : (
        <ul className="h-list" style={{ maxWidth: 'none' }}>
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
    </ProShell>
  );
}
