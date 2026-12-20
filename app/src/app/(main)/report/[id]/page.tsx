'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useLocal } from '@/lib/bus';
import { buildLetter, letterProblem, loadReports, markReported, OFFICES, OFFICES_CHECKED, officesFor, type OfficeId } from '@/lib/officials';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { useAccount, useProblems } from '@/ui/hooks';
import { usePost } from '@/ui/usePost';
import type { StoredProblem } from '@/lib/problems';

const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Report a public problem to the office in charge: Oasis writes the letter, the person sends it. Echo never sends it. */
export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const p = useProblems().find((x) => x.id === id);
  if (!p) return <div className="e-empty"><b>Post not found</b><Link href="/" className="e-btn sm">Home</Link></div>;
  return <Report p={p} />;
}

function Report({ p }: { p: StoredProblem }) {
  const { ev } = usePost(p);
  const account = useAccount();
  const offices = useMemo(() => officesFor(p), [p]);
  const [officeId, setOfficeId] = useState<OfficeId>(offices[0].id);
  const office = OFFICES[officeId];
  const date = useLocal(today, '');
  const sent = useLocal(() => loadReports(p.id), [], [p.id]);
  const done = sent.find((r) => r.office === officeId);
  const [sign, setSign] = useState('');
  const [text, setText] = useState('');
  const [edited, setEdited] = useState(false);
  const [pick, setPick] = useState(false);
  const [copied, setCopied] = useState(false);
  const letter = buildLetter(p, office, ev, sign || account?.org || account?.name || '', date);
  // The letter follows the office and signature until the person edits it by hand.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!edited) setText(letter.body);
  }, [letter.body, edited]);
  const err = letterProblem(text);

  const copy = async () => {
    if (err) return;
    try { await navigator.clipboard.writeText(text); } catch { /* the text stays selectable */ }
    setCopied(true);
    markReported(p.id, officeId);
  };
  const mail = `mailto:?subject=${encodeURIComponent(letter.subject)}&body=${encodeURIComponent(text)}`;
  const share = () => {
    if (err) return;
    if (navigator.share) navigator.share({ title: letter.subject, text }).then(() => markReported(p.id, officeId)).catch(() => {});
    else copy();
  };

  return (
    <div className="rp">
      <header className="rp-head">
        <p className="rp-eye">Report to</p>
        <h1 className="rp-office">{office.name}</h1>
        <p className="rp-handles">{office.handles}</p>
        {offices.length > 1 && <button type="button" className="rp-change" onClick={() => setPick(true)}>Change office<Icon name="chev" size={16} /></button>}
      </header>

      <section className="rp-paper" aria-label="Your letter">
        <label className="e-sr" htmlFor="rp-text">Letter</label>
        <textarea id="rp-text" className="rp-text" value={text} spellCheck onChange={(e) => { setText(e.target.value); setEdited(true); setCopied(false); }} rows={Math.max(12, Math.round(text.length / 34) + text.split('\n').length)} />
        <label className="rp-sign">
          <span>Sign as</span>
          <input className="e-in" value={sign} maxLength={80} placeholder={account?.org || account?.name || `Residents of ${p.area || 'our area'}`} onChange={(e) => setSign(e.target.value)} />
        </label>
        {edited && <button type="button" className="rp-reset" onClick={() => setEdited(false)}>Undo my edits</button>}
      </section>
      {err && <p className="e-err" role="alert">{err}</p>}

      <ol className="rp-steps">
        <li><span className="rp-n">1</span><div><b>Copy the letter</b><small>Print it or paste it where you send it.</small></div></li>
        <li><span className="rp-n">2</span><div><b>Send it yourself</b><small>{office.how}</small>
          {office.url && <a className="rp-link" href={office.url} target="_blank" rel="noopener noreferrer">Official website<Icon name="link" size={14} /></a>}</div></li>
        <li><span className="rp-n">3</span><div><b>Follow up in 2 weeks</b><small>No answer? Take it to the next office on the list.</small></div></li>
      </ol>

      <div className="rp-bar">
        <button type="button" className="e-btn pri wide" disabled={!!err} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={18} />{copied ? 'Copied' : 'Copy letter'}</button>
        <div className="rp-two">
          <a className={'e-btn wide' + (err ? ' off' : '')} aria-disabled={!!err} href={err ? undefined : mail} onClick={() => !err && markReported(p.id, officeId)}><Icon name="mail" size={18} />Email</a>
          <button type="button" className="e-btn wide" disabled={!!err} onClick={share}><Icon name="share" size={18} />Share</button>
        </div>
      </div>

      {done && <p className="rp-done"><Icon name="check" size={16} />Marked as reported to {office.name}</p>}
      <p className="rp-note">Echo does not send this letter or share your details. Offices checked {OFFICES_CHECKED}; confirm with the office before you go.</p>

      {pick && (
        <Sheet title="Choose office" onClose={() => setPick(false)}>
          <ul className="rp-list">
            {offices.map((o) => (
              <li key={o.id}>
                <button type="button" className={'rp-opt' + (o.id === officeId ? ' on' : '')} aria-pressed={o.id === officeId} onClick={() => { setOfficeId(o.id); setEdited(false); setCopied(false); setPick(false); }}>
                  <span><b>{o.name}</b><small>{o.handles}</small></span>
                  {o.id === officeId && <Icon name="check" size={18} />}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
