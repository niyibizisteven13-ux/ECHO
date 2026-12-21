'use client';
import { useEffect, useRef } from 'react';
import { parseLink, PLATFORM_NAME } from '@/lib/embed';
import { parseDoc } from '@/lib/doc';
import { ARTICLE_MAX, ARTICLE_MIN, readMinutes } from '@/lib/article';
import type { Draft } from '@/lib/draft';
import dynamic from 'next/dynamic';
import { DocCard } from '@/ui/Post';
import { Icon } from '@/ui/Icon';

/** The player loads only once a link is pasted. */
const EmbedPlayer = dynamic(() => import('@/ui/Embed').then((m) => m.EmbedPlayer), { ssr: false });

/** What a pasted link is: a video or post from another app, a document, or nothing Echo can show. */
export function readLink(url: string, ratio?: number) {
  const e = url.trim() ? parseLink(url) : null;
  if (e) return { embed: ratio ? { ...e, ratio } : e, doc: null };
  const doc = url.trim() ? parseDoc(url) : null;
  return { embed: null, doc };
}

/**
 * Link, for everyone: paste a YouTube, TikTok, Instagram, Facebook, X or Threads link and it plays in that
 * app's own player at its real shape; or a PDF, Word, slides or Google Doc link, shown as a card that opens
 * the whole document. The title comes from the platform, so the person only checks it.
 */
export function LinkStage({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const { embed, doc } = readLink(d.url, d.ratio);
  const key = embed?.url ?? '';
  const auto = useRef('');

  useEffect(() => {
    if (!key) return;
    let on = true;
    fetch('/api/embed?url=' + encodeURIComponent(key)).then((r) => (r.ok ? r.json() : null)).then((j: { title?: string; ratio?: number } | null) => {
      if (!on || !j) return;
      if (j.ratio) set({ ratio: j.ratio });
      if (j.title && (d.text.trim() === '' || d.text === auto.current)) { auto.current = j.title; set({ text: j.title }); }
    }).catch(() => {});
    return () => { on = false; };
    // Only when the link changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const paste = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) set({ url: t.trim(), ratio: undefined }); } catch { /* typing still works */ }
  };
  const bad = d.url.trim().length > 8 && !embed && !doc;

  return (
    <div className="pe-below pe-link">
      <label className="pe-url">
        <Icon name="link" size={20} />
        <input value={d.url} inputMode="url" autoFocus aria-label="Paste a link" placeholder="Paste a link" aria-invalid={bad} aria-describedby="pe-url-hint"
          onChange={(e) => set({ url: e.target.value, ratio: undefined })} />
        {!d.url && <button type="button" className="pe-chip" onClick={paste}>Paste</button>}
        {!!d.url && <button type="button" className="pe-ib" aria-label="Clear link" onClick={() => set({ url: '', ratio: undefined })}><Icon name="close" size={20} /></button>}
      </label>
      <p id="pe-url-hint" className={'pe-hint' + (bad ? ' bad' : '')} role={bad ? 'alert' : undefined}>
        {bad ? 'Use one public video or post link, or a PDF, Word, slides or Google Doc link (https).' : `${Object.values(PLATFORM_NAME).join(', ')}, or a document.`}
      </p>
      {embed && <div className="pe-prev"><EmbedPlayer e={embed} title={d.text || PLATFORM_NAME[embed.platform]} /></div>}
      {doc && <div className="pe-prev"><DocCard doc={doc} title={d.text || doc.name} /></div>}
      {(embed || doc) && (
        <label className="pe-field">
          <span>Title</span>
          <input value={d.text} maxLength={120} placeholder={embed ? 'From the post…' : 'What is this document?'} onChange={(e) => set({ text: e.target.value })} />
        </label>
      )}
    </div>
  );
}

/** Article: a title and the whole text. "## " makes a heading, "- " a list. Nothing is cut when it is shown. */
export function ArticleStage({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const words = d.body.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="pe-below pe-art">
      <input className="pe-art-t" value={d.text} maxLength={120} autoFocus aria-label="Title" placeholder="Title"
        onChange={(e) => set({ text: e.target.value })} />
      <textarea className="pe-art-b" value={d.body} maxLength={ARTICLE_MAX} aria-label="Write your article" aria-describedby="pe-art-hint"
        placeholder={'Write your article…\n\n## A heading\n- a point'} onChange={(e) => set({ body: e.target.value })} />
      <p id="pe-art-hint" className="pe-hint">
        {words} words · {readMinutes(d.body)} min read{d.body.trim().length < ARTICLE_MIN ? ' · write a little more' : ''} · ## heading, - list
      </p>
    </div>
  );
}
