'use client';
import '@/ui/tokens.css';
import './globals.css';
import '@/ui/ui.css';

/** Last line of defence: the whole app failed to start. Plain, no tab bar, one button. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="st" aria-labelledby="st-title">
          <h1 id="st-title">Tornship didn&apos;t load</h1>
          <p>Check your connection, then try again. Your drafts are safe on this phone.</p>
          <div className="st-act"><button type="button" className="e-btn pri" onClick={reset}>Try again</button></div>
        </main>
      </body>
    </html>
  );
}
