'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useLocal } from '@/lib/bus';
import { cardInk, cardVar, loadPhoto } from '@/lib/media';
import type { Category, StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { PostVisual } from './PostVisual';
import { Glyph } from '@/ui/Glyph';

/** The square picture of a post: its photo, its text card, or a picture Echo draws from the topic. */
export function Media({ p, big }: { p: StoredProblem; big?: boolean }) {
  const photo = useLocal(() => (p.media?.kind === 'photo' ? loadPhoto(p.id) : null), null, [p.id, p.media?.kind]);
  if (photo) return <img className="m-img" src={photo} alt={`Photo: ${p.title}`} />;
  if (p.media?.kind === 'text') {
    return <div className={'m-card' + (big ? ' big' : '')} style={{ background: cardVar(p.media.bg), color: cardInk(p.media.bg) }}><span>{p.title}</span></div>;
  }
  return (
    <div className="m-auto">
      <span className="m-bg" aria-hidden="true"><PostVisual id={p.id} category={p.category} /></span>
      <span className="m-emoji" aria-hidden="true"><Glyph e={CAT_EMOJI[(p.category as Category) ?? 'other'] ?? '📌'} size={72} /></span>
    </div>
  );
}
