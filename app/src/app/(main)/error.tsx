'use client';
import { useEffect } from 'react';
import { StateScreen } from '@/ui/StateScreen';

/** A screen crashed. Nothing on the phone is lost: drafts, posts and Solve progress stay saved. */
export default function ScreenError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Only the short code goes to the console: never post text or personal data.
  useEffect(() => { console.error('Echo screen error', error.digest ?? error.name); }, [error]);
  return (
    <StateScreen icon="alert" title="Something went wrong"
      text="Your posts and drafts are safe on this phone. Try again."
      action={<button type="button" className="e-btn pri" onClick={reset}>Try again</button>}
      more={{ href: '/', label: 'Go home' }} />
  );
}
