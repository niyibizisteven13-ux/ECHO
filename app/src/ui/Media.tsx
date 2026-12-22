'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useLocal } from '@/lib/bus';
import { cardInk, cardVar, loadPhoto, loadPhotos } from '@/lib/media';
import type { Category, StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { PostVisual } from './PostVisual';
import { EmbedHold, EmbedThumb } from './EmbedStill';
import { ArticleCover, Carousel, DocCard, frameRatio } from './Post';
import { useEffect, useState } from 'react';
import { coversWithPlayer, type Embed } from '@/lib/embed';
import { Icon } from './Icon';
import { Glyph } from '@/ui/Glyph';

/**
 * The picture of a post: its photo, its text card, a picture Echo draws from the topic, or a link from
 * another app. `live` plays that link in the app's own player (feed); otherwise a still is shown (grid).
 */
export function Media({ p, big, live }: { p: StoredProblem; big?: boolean; live?: boolean }) {
  const photo = useLocal(() => (p.media?.kind === 'photo' ? loadPhoto(p.id) : null), null, [p.id, p.media?.kind]);
  const n = p.media?.kind === 'photos' ? p.media.n : 0;
  const photos = useLocal(() => (n ? loadPhotos(p.id, n) : []), [], [p.id, n]);
  if (p.media?.kind === 'photos' && photos.length) {
    if (live && photos.length > 1) return <Carousel photos={photos} ratio={p.media.ratio} title={p.title} />;
    return <><img className="m-img" src={photos[0]} alt={`Photo: ${p.title}`} />{photos.length > 1 && <span className="m-many" aria-label={`${photos.length} photos`}><Icon name="grid" size={16} /></span>}</>;
  }
  if (p.media?.kind === 'doc') return <DocCard doc={p.media.doc} title={p.title} still={!live} />;
  if (p.media?.kind === 'article') return <ArticleCover title={p.title} body={p.media.body} />;
  if (p.media?.kind === 'embed') return live ? <Live e={p.media.embed} title={p.title} /> : coversWithPlayer(p.media.embed) ? <Live e={p.media.embed} title={p.title} cover /> : <EmbedThumb e={p.media.embed} title={p.title} />;
  if (photo) return live ? <Photo src={photo} alt={`Photo: ${p.title}`} ratio={p.media?.kind === 'photo' ? p.media.ratio : undefined} /> : <img className="m-img" src={photo} alt={`Photo: ${p.title}`} />;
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

/**
 * One photo in the feed at its own shape, like Instagram: tall up to 4:5, wide down to 1.91:1, square stays square.
 * The shape is saved with the post, so the card does not jump; older posts measure it once the photo loads.
 */
function Photo({ src, alt, ratio }: { src: string; alt: string; ratio?: number }) {
  const [seen, setSeen] = useState(0);
  const r = frameRatio(ratio || seen || 1);
  return (
    <span className="m-ph" style={{ aspectRatio: r }}>
      <img className="m-img" src={src} alt={alt} onLoad={(e) => { const i = e.currentTarget; if (!ratio && i.naturalHeight) setSeen(i.naturalWidth / i.naturalHeight); }} />
    </span>
  );
}

/** The player's code loads only when a link post is on screen to play; until then its still holds the place. */
type Player = typeof import('./Embed').EmbedPlayer;
function Live({ e, title, cover }: { e: Embed; title: string; cover?: boolean }) {
  const [P, setP] = useState<Player | null>(null);
  useEffect(() => { let on = true; import('./Embed').then((m) => { if (on) setP(() => m.EmbedPlayer); }); return () => { on = false; }; }, []);
  return P ? (cover ? <P e={e} title={title} cover /> : <P e={e} title={title} auto />) : cover ? <EmbedThumb e={e} title={title} /> : <EmbedHold e={e} title={title} />;
}
