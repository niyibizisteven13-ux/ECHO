'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useLocal } from '@/lib/bus';
import { loadMine, type StoredProblem } from '@/lib/problems';
import { hideReported, report, REASONS, undoReport, HIDE_AT, type Why } from '@/lib/safety';
import { Sheet } from './Sheet';
import { Icon } from './Icon';

/** Report, like Instagram: pick one reason, done. "Copied my idea" asks which of your earlier posts shows it. */
export function ReportSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const [why, setWhy] = useState<Why | null>(null);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const older = useLocal(() => loadMine().filter((x) => x.id !== p.id && x.at < p.at), [], [p.id]);

  const send = (w: Why, original?: StoredProblem) => {
    const r = report(p, w, original);
    if (!r.ok) { setErr(r.message); return; }
    setDone(true);
  };

  if (done) {
    return (
      <Sheet title="Thanks for telling us" onClose={() => { hideReported(p.id); onClose(); }}>
        <ul className="rp-done">
          <li><Icon name="eye" size={20} /><span>Hidden from your feed.</span></li>
          <li><Icon name="shield" size={20} /><span>Tornship reviews every report. When {HIDE_AT} people report a post, it is hidden for everyone until a reviewer decides.</span></li>
          <li><Icon name="flag" size={20} /><span>The person is not told who reported.</span></li>
        </ul>
        <button type="button" className="e-btn wide" onClick={() => { undoReport(p.id); onClose(); }}>Undo</button>
        <Link href="/rules" className="rp-rules">Community rules</Link>
      </Sheet>
    );
  }

  if (why === 'copied_idea') {
    return (
      <Sheet title="Which post was yours?" sub="Tornship dates every post. Your post must be older than this one." onClose={onClose}>
        {older.length ? (
          <ul className="rp-list">
            {older.map((o) => (
              <li key={o.id}><button type="button" onClick={() => send('copied_idea', o)}>
                <span><b>{o.title}</b><small>{new Date(o.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span><Icon name="chev" size={18} />
              </button></li>
            ))}
          </ul>
        ) : <p className="e-p">You have no post older than this one on this phone, so Tornship cannot show the idea was yours first.</p>}
        {err && <p className="c-err" role="alert">{err}</p>}
        <button type="button" className="e-btn ghost wide" onClick={() => setWhy(null)}><Icon name="back" size={18} />Other reasons</button>
      </Sheet>
    );
  }

  return (
    <Sheet title="Report" sub="Why are you reporting this post?" onClose={onClose}>
      <ul className="rp-list">
        {REASONS.map((r) => (
          <li key={r.id}><button type="button" onClick={() => (r.id === 'copied_idea' ? setWhy(r.id) : send(r.id))}>
            <span><b>{r.label}</b><small>{r.hint}</small></span><Icon name="chev" size={18} />
          </button></li>
        ))}
      </ul>
      {err && <p className="c-err" role="alert">{err}</p>}
      <Link href="/rules" className="rp-rules">Community rules</Link>
    </Sheet>
  );
}
