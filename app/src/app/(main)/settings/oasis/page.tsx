'use client';
import Link from 'next/link';
import { useLocal } from '@/lib/bus';
import { forgetAll, forgetNote, loadNotes, type Note } from '@/lib/oasisNotes';
import { Icon } from '@/ui/Icon';

/** What Oasis remembers about this person: kept on this phone, each note erasable. */
export default function OasisMemory() {
  const notes = useLocal<Note[]>(loadNotes, []);
  return (
    <div className="st-page">
      <header className="px-top">
        <Link href="/settings" className="px-back" aria-label="Back to settings"><Icon name="back" size={22} /></Link>
        <span className="px-eyebrow">Oasis memory</span>
        <span aria-hidden="true" />
      </header>
      <h1 className="e-sr">What Oasis remembers</h1>
      <p className="st-lead">Oasis uses these in every answer. They stay on this phone. Say “remember that…” to add one.</p>
      {notes.length ? (
        <>
          <ul className="st-list">
            {notes.map((n) => (
              <li key={n.at} className="st-info st-note">
                <span className="st-ic" aria-hidden="true"><Icon name="bulb" size={22} /></span>
                <span className="st-l">{n.text}</span>
                <button type="button" className="st-forget" aria-label={`Forget ${n.text}`} onClick={() => forgetNote(n.at)}>Forget</button>
              </li>
            ))}
          </ul>
          <button type="button" className="st-out" onClick={() => { if (window.confirm('Forget everything Oasis remembers?')) forgetAll(); }}><Icon name="trash" size={20} />Forget all</button>
        </>
      ) : <p className="st-empty">Nothing yet.</p>}
    </div>
  );
}
