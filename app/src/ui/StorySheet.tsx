'use client';
import { useState } from 'react';
import { kitText, storyKit } from '@/accounts/story';
import type { StoredProblem } from '@/lib/problems';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { usePost } from './usePost';
import { Em } from '@/ui/Glyph';

/** For journalists and researchers: the numbers, the words, what to be careful about, and a line to cite. */
export function StorySheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const { ev } = usePost(p);
  const [now] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const url = typeof location === 'undefined' ? '' : `${location.origin}/post/${p.id}`;
  const k = storyKit(p, ev, url, now);
  const copy = () => { navigator.clipboard?.writeText(kitText(k)).then(() => setCopied(true)).catch(() => setCopied(false)); };
  return (
    <Sheet title="Story kit" sub={k.status} onClose={onClose}>
      <ul className="k-facts">{k.facts.map((f) => <li key={f}>{f}</li>)}</ul>
      {k.quote && <p className="k-quote">“{k.quote}” <small>(anonymous)</small></p>}
      <ul className="k-warn">{k.cautions.map((c) => <li key={c}><span aria-hidden="true"><Em>{"⚠️ "}</Em></span>{c}</li>)}</ul>
      <p className="k-cite"><b>Cite: </b>{k.citation}</p>
      <div className="k-acts">
        <button type="button" className="e-btn pri" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={18} />{copied ? 'Copied' : 'Copy kit'}</button>
      </div>
    </Sheet>
  );
}
