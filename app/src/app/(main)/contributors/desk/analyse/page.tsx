'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useLocal } from '@/lib/bus';
import { allProblems, evidenceFor, loadMe, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { checkNote, loadAnalyses, NOTE_MAX, saveAnalysis, verdictLabel, VERDICTS, type Verdict } from '@/pro/analysis';
import { ProShell, useMe } from '@/pro/ProShell';
import { Glyph } from '@/ui/Glyph';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { Tiles } from '@/ui/sheets';

/** Questions people posted (not links), the ones nobody analysed yet first. */
const questions = () => allProblems().filter((p) => p.media?.kind !== 'embed' && !p.source?.contributor);

/** Pro dashboard, Analyse tab: read a question, tap a verdict, add a line. It shows on the post. */
export default function ProAnalyse() {
  const me = useMe();
  const list = useLocal(questions, [] as StoredProblem[]);
  const [open, setOpen] = useState<StoredProblem | null>(null);
  const mine = (id: string) => (me ? loadAnalyses(id).find((a) => a.by === me.name) : undefined);
  const sorted = [...list].sort((a, b) => Number(!!mine(a.id)) - Number(!!mine(b.id)) || loadAnalyses(a.id).length - loadAnalyses(b.id).length || b.at - a.at);
  const todo = sorted.filter((p) => !mine(p.id)).length;
  return (
    <ProShell>
      <h2 className="pro-h">Analyse <small>· {todo} waiting</small></h2>
      <ul className="pr-list">
        {sorted.map((p) => {
          const m = mine(p.id);
          const e = evidenceFor(p, loadMe(p.id));
          return (
            <li key={p.id} className="pr-row">
              <Link href={'/post/' + p.id} className="pr-main">
                <span className="h-av" aria-hidden="true"><Glyph e={CAT_EMOJI[(p.category as Category) ?? 'other'] ?? '📌'} size={22} /></span>
                <span className="pr-t"><b>{p.title}</b><small>{[p.area, `${e.affected} me too`, p.sample ? 'Sample' : '', m ? `You: ${verdictLabel(m.verdict)}` : ''].filter(Boolean).join(' · ')}</small></span>
              </Link>
              <button type="button" className={'e-btn sm' + (m ? '' : ' pri')} aria-label={`${m ? 'Edit' : 'Analyse'}: ${p.title}`} onClick={() => setOpen(p)}>
                <Icon name={m ? 'check' : 'evidence'} size={18} />{m ? 'Edit' : 'Analyse'}
              </button>
            </li>
          );
        })}
      </ul>
      {open && me && <AnalyseSheet p={open} by={{ name: me.name, verified: me.verified }} onClose={() => setOpen(null)} />}
    </ProShell>
  );
}

function AnalyseSheet({ p, by, onClose }: { p: StoredProblem; by: { name: string; verified: boolean }; onClose: () => void }) {
  const old = loadAnalyses(p.id).find((a) => a.by === by.name);
  const [v, setV] = useState<Verdict | null>(old?.verdict ?? null);
  const [text, setText] = useState(old?.text ?? '');
  const [err, setErr] = useState('');
  const save = () => {
    if (!v) return;
    const bad = checkNote(text);
    if (bad) { setErr(bad); return; }
    saveAnalysis(p.id, { by: by.name, verified: by.verified, verdict: v, text, at: Date.now() });
    onClose();
  };
  return (
    <Sheet title="Your analysis" sub={p.title} onClose={onClose}>
      <Tiles label="Your verdict" items={VERDICTS.map((x) => ({ e: x.e, t: x.t, on: v === x.id, go: () => setV(x.id) }))} />
      <textarea className="pp-in" rows={3} value={text} maxLength={NOTE_MAX + 20} style={{ marginTop: 'var(--space-3)' }}
        onChange={(e) => { setText(e.target.value); setErr(''); }} placeholder="One line: why? (optional)" aria-label="Why? (optional)" />
      {err && <p className="c-err" role="alert">{err}</p>}
      <button type="button" className="e-btn pri wide" style={{ marginTop: 'var(--space-3)' }} disabled={!v} onClick={save}>Save</button>
    </Sheet>
  );
}
