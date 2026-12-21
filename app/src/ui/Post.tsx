'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useRef, useState } from 'react';
import { blocks, readMinutes } from '@/lib/article';
import type { DocLink } from '@/lib/doc';
import { Icon } from './Icon';

/** A document shared as a link: name, kind and where it lives. It opens whole, in its own viewer; Echo never cuts it. */
export function DocCard({ doc, title, still }: { doc: DocLink; title: string; still?: boolean }) {
  return (
    <div className="dc">
      <span className="dc-ic" aria-hidden="true"><Icon name="evidence" size={40} /></span>
      <b className="dc-t">{title}</b>
      <small>{doc.type} · {doc.host}</small>
      {!still && <a className="dc-open" href={doc.url} target="_blank" rel="noopener noreferrer nofollow"><Icon name="share" size={16} />Open document</a>}
    </div>
  );
}

/** Keep a collection's frame between 4:5 (tall) and 1.91:1 (wide), like Instagram. Each photo sits whole inside it. */
export const frameRatio = (r: number) => Math.min(1.91, Math.max(0.8, Number.isFinite(r) && r > 0 ? r : 1));

/**
 * A photo collection, swiped like an Instagram carousel. Nothing is cropped: the frame takes the first photo's
 * shape and every photo is shown whole inside it. Arrows for mouse and keyboard, dots to show where you are.
 */
export function Carousel({ photos, ratio, title }: { photos: string[]; ratio: number; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = Math.max(0, Math.min(photos.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
    setAt(n);
  };
  const onScroll = () => { const el = track.current; if (el && el.clientWidth) setAt(Math.round(el.scrollLeft / el.clientWidth)); };
  return (
    <div className="cr" style={{ aspectRatio: frameRatio(ratio) }} role="group" aria-roledescription="carousel" aria-label={`${photos.length} photos: ${title}`}>
      <div className="cr-track" data-noswipe ref={track} onScroll={onScroll} tabIndex={0} aria-label="Photos, use arrow keys to move"
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); } }}>
        {photos.map((p, i) => (
          <div className="cr-slide" key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${photos.length}`}>
            <img src={p} alt={i === 0 ? `Photo: ${title}` : ''} loading={i ? 'lazy' : undefined} draggable={false} />
          </div>
        ))}
      </div>
      <span className="cr-n" aria-hidden="true">{at + 1}/{photos.length}</span>
      {at > 0 && <button type="button" className="cr-arr l" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); go(at - 1); }}><Icon name="back" size={18} /></button>}
      {at < photos.length - 1 && <button type="button" className="cr-arr r" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); go(at + 1); }}><Icon name="chev" size={18} /></button>}
      <span className="cr-dots" aria-hidden="true">{photos.map((_, i) => <i key={i} className={i === at ? 'on' : ''} />)}</span>
    </div>
  );
}

/** The top of an article in the feed: its title in big type and how long it takes to read. */
export function ArticleCover({ title, body }: { title: string; body: string }) {
  return (
    <div className="ac">
      <small><Icon name="book" size={16} />Article · {readMinutes(body)} min read</small>
      <b>{title}</b>
    </div>
  );
}

/**
 * The whole article, from plain text to headings, paragraphs and lists (never HTML). In the feed it opens in place
 * with "Read all"; on the post page it is shown in full from the start.
 */
export function ArticleBody({ body, full }: { body: string; full?: boolean }) {
  const [open, setOpen] = useState(!!full);
  const all = blocks(body);
  const long = all.length > 2 || body.length > 420;
  const show = open || !long ? all : all.slice(0, 2);
  return (
    <div className={'ab' + (!open && long ? ' cut' : '')}>
      {show.map((b, i) => b.t === 'h' ? <h3 key={i}>{b.text}</h3>
        : b.t === 'ul' ? <ul key={i}>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>
        : <p key={i}>{b.text}</p>)}
      {long && !open && <button type="button" className="ab-more" aria-expanded={false} onClick={() => setOpen(true)}>Read all</button>}
    </div>
  );
}
