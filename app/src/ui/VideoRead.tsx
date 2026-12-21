'use client';
import { useEffect, useState } from 'react';
import type { VideoRead as Read } from '@/brain/video';
import { useLocal } from '@/lib/bus';
import { loadRead, syncRead } from '@/lib/postPlan';
import { OasisMark } from '@/solve/OasisMark';
import { OasisLoader } from './OasisLoader';
import { Icon } from './Icon';

/** The details: what the video shows, signs people care, research, claims to check, sources. */
export function ReadDetails({ r }: { r: Read }) {
  const rows: Array<[string, string[]]> = [
    ['Problem', r.problem ? [r.problem] : []],
    ['Who', [r.who, r.where].filter(Boolean).length ? [[r.who, r.where].filter(Boolean).join(', ')] : []],
    ['Signs', r.signals],
    ['Viewers', r.viewers ? [r.viewers] : []],
    ['Research', r.found],
    ['To check', r.check],
  ];
  return (
    <>
      <dl className="vr-rows">
        {rows.filter(([, v]) => v.length).map(([k, v]) => (
          <div key={k}><dt>{k}</dt>{v.map((x) => <dd key={x}>{x}</dd>)}</div>
        ))}
      </dl>
      {r.sources.length > 0 && (
        <ul className="vr-src" aria-label="Sources">
          {r.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}
        </ul>
      )}
      <p className="vr-note">Read: {r.read.join(' · ') || 'Title'}. Oasis did not watch the video. Oasis is AI and can be wrong.</p>
    </>
  );
}

/**
 * Under a video post: what Oasis read and researched the moment it was posted. Closed by default (one line);
 * details open on tap. Shows nothing for posts without a video or before the phone has a reading.
 */
export function VideoRead({ id, url }: { id: string; url: string }) {
  const saved = useLocal(() => loadRead(id), null, [id]);
  useEffect(() => { void syncRead(id, url); }, [id, url]);
  const [open, setOpen] = useState(false);
  if (!saved) return null;
  if (saved.pending) return <div className="vr"><OasisLoader size={32} statusText="Oasis is reading the video" /></div>;
  const r = saved.read;
  if (!r) return null;
  return (
    <section className="vr" aria-label="Oasis read this video">
      <button type="button" className="vr-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <OasisMark size={20} />
        <span>{r.summary}</span>
        <span className={'vr-chev' + (open ? ' on' : '')}><Icon name="chev" size={18} /></span>
      </button>
      {open && <ReadDetails r={r} />}
    </section>
  );
}

/** In the comments sheet: Oasis's one line on what viewers said, read the moment the link was posted. */
export function ViewersSay({ id, url }: { id: string; url: string }) {
  const r = useLocal(() => loadRead(id)?.read ?? null, null, [id]);
  useEffect(() => { void syncRead(id, url); }, [id, url]);
  if (!r?.viewers) return null;
  return (
    <div className="vr-says" role="note" aria-label="Oasis on these comments">
      <OasisMark size={20} />
      <p>{r.viewers}<small>Oasis is AI and can be wrong.</small></p>
    </div>
  );
}
