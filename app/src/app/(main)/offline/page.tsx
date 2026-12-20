'use client';
import { StateScreen } from '@/ui/StateScreen';

/** Shown when there is no connection and this screen was never opened on this phone. */
export default function Offline() {
  return (
    <StateScreen icon="globe" title="You're offline"
      text="Posts, drafts and Solve stay saved on this phone. Echo catches up when you're back."
      action={<button type="button" className="e-btn pri" onClick={() => location.reload()}>Try again</button>}
      more={{ href: '/', label: 'Open Home' }} />
  );
}
