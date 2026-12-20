'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useLocal } from '@/lib/bus';
import { cardInk, cardVar, loadPhoto } from '@/lib/media';
import type { Category, StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { PostVisual } from './PostVisual';
import { EmbedPlayer, EmbedThumb } from './Embed';
import { Glyph } from '@/ui/Glyph';

/**
 * The picture of a post: its photo, its text card, a picture Echo draws from the topic, or a link from
 * another app. `live` plays that link in the app's own player (feed); otherwise a still is shown (grid).
 */
export function Media({ p, big, live }: { p: StoredProblem; big?: boolean; live?: boolean }) {
  const photo = useLocal(() => (p.media?.kind === 'photo' ? loadPhoto(p.id) : null), null, [p.id, p.media?.kind]);
  if (p.media?.kind === 'embed') return live ? <EmbedPlayer e={p.media.embed} title={p.title} /> : <EmbedThumb e={p.media.embed} title={p.title} />;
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
