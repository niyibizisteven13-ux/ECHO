'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { postEvents, record } from '@/automation/outbox';
import { PLATFORM_NAME } from '@/lib/embed';
import { CATEGORIES, loadMine, saveMine, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI, guessCategory } from '@/lib/report';
import { checkLink, clearDraft, EMPTY_DRAFT, loadDraft, makeLinkPost, saveDraft, TEXT_MAX, TITLE_MAX, TITLE_MIN, type LinkDraft } from '@/pro/post';
import { ProShell, useMe } from '@/pro/ProShell';
import { EmbedPlayer } from '@/ui/Embed';
import { Glyph } from '@/ui/Glyph';
import { Icon } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';

/** Pro dashboard, Post tab: paste a link, write a title, see exactly how it shows in the feed, then Share. */
export default function ProPost() {
  const me = useMe();
  const [d, setD] = useState<LinkDraft>(EMPTY_DRAFT);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<{ field: keyof LinkDraft | ''; message: string }>({ field: '', message: '' });
  const [done, setDone] = useState<StoredProblem | null>(null);
  const [topics, setTopics] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved draft once from the browser after load
  useEffect(() => { setD(loadDraft()); setReady(true); }, []);
  useEffect(() => { if (ready) saveDraft(d); }, [d, ready]);
  const set = (p: Partial<LinkDraft>) => { setD((x) => ({ ...x, ...p })); setErr({ field: '', message: '' }); };

  const link = d.link.trim() ? checkLink(d.link) : null;
  const embed = link?.ok ? link.embed : null;
  const guessed = guessCategory(`${d.title} ${d.text}`);
  const cat: Category = d.topic || guessed;
  const catLabel = CATEGORIES.find((c) => c.id === cat)?.label ?? 'Other';
  const title = d.title.trim();

  const paste = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) set({ link: t.trim() }); } catch { /* the browser said no; typing still works */ }
  };

  const share = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!me) return;
    const r = makeLinkPost(d, { name: me.name, verified: me.verified });
    if (!r.ok) { setErr({ field: r.field, message: r.message }); return; }
    saveMine([r.post, ...loadMine()]);
    record(postEvents(r.post.id, r.post, r.post.at), r.post.title, r.post.at);
    clearDraft();
    setD(EMPTY_DRAFT);
    setDone(r.post);
  };

  if (done) return <ProShell><Shared p={done} onAgain={() => setDone(null)} /></ProShell>;

  const bad = (f: keyof LinkDraft) => (err.field === f ? { 'aria-invalid': true, 'aria-describedby': 'pp-err' } : {});
  return (
    <ProShell wide>
      <form className="pp" onSubmit={share} noValidate>
        <section className="pp-form" aria-label="Post details">
          <label className="pp-f">
            <span className="pp-l">Link</span>
            <span className="pp-link">
              <Icon name="link" size={20} />
              <input value={d.link} onChange={(e) => set({ link: e.target.value })} inputMode="url" autoComplete="off" spellCheck={false}
                placeholder="https://youtube.com/watch?v=…" aria-label="Link" {...bad('link')} />
              <button type="button" className="e-btn sm" onClick={paste}>Paste</button>
            </span>
            {link && (link.ok
              ? <small className="pp-ok"><Icon name="check" size={16} />{PLATFORM_NAME[link.embed.platform]} {link.embed.shape === 'post' ? 'post' : link.embed.shape === 'tall' ? 'short video' : 'video'}</small>
              : <small className="pp-hint">{link.message}</small>)}
            {!link && <small className="pp-hint">YouTube, TikTok, Instagram, Facebook, X or Threads. It plays in their own player.</small>}
          </label>

          <label className="pp-f">
            <span className="pp-l">Title <small>{title.length}/{TITLE_MAX}</small></span>
            <input className="pp-in" value={d.title} maxLength={TITLE_MAX + 20} onChange={(e) => set({ title: e.target.value })}
              placeholder="What problem does it show or solve?" aria-label="Title" {...bad('title')} />
          </label>

          <label className="pp-f">
            <span className="pp-l">Words <small>{d.text.trim().length}/{TEXT_MAX}</small></span>
            <textarea className="pp-in" rows={4} value={d.text} maxLength={TEXT_MAX + 50} onChange={(e) => set({ text: e.target.value })}
              placeholder="Why it matters, what people can do (optional)" aria-label="Words" {...bad('text')} />
          </label>

          <div className="pp-row">
            <label className="pp-f">
              <span className="pp-l">Place</span>
              <span className="pp-link"><Icon name="pin" size={20} /><input value={d.area} maxLength={40} onChange={(e) => set({ area: e.target.value })} placeholder="Huye, Kigali…" aria-label="Place" {...bad('area')} /></span>
            </label>
            <div className="pp-f">
              <span className="pp-l" id="pp-topic">Topic</span>
              <button type="button" className="pp-topic" aria-expanded={topics} onClick={() => setTopics(!topics)}>
                <Glyph e={CAT_EMOJI[cat]} /><span id="pp-topic-v">{catLabel}</span><small>{d.topic ? 'You chose' : 'by Oasis'}</small>
              </button>
            </div>
          </div>
          {topics && (
            <div className="pe-topics" role="group" aria-label="Choose a topic">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" className={'e-btn sm' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id}
                  onClick={() => { set({ topic: c.id === guessed ? '' : c.id }); setTopics(false); }}>
                  <Glyph e={CAT_EMOJI[c.id]} />{c.label}
                </button>
              ))}
            </div>
          )}

          {err.message && <p className="c-err" id="pp-err" role="alert">{err.message}</p>}
          <p className="n-note"><Icon name="shield" size={16} />No phone numbers or emails. Your name shows on the post.</p>
          <p className="n-note"><Icon name="bookmark" size={16} />Draft saved on this phone.</p>
          <button type="submit" className="n-post" disabled={!embed || title.length < TITLE_MIN}><Icon name="send" size={20} />Share to Echo</button>
        </section>

        <section className="pp-prev" aria-label="Preview">
          <h2 className="pro-h">Preview</h2>
          <div className="f-card pp-card">
            <header className="f-head">
              <span className="f-av" aria-hidden="true"><Glyph e={CAT_EMOJI[cat]} size={22} /></span>
              <span className="f-who">
                <b><span className="f-by">{me?.name ?? 'You'}{me?.verified && <Verified size={14} />}</span></b>
                <small>{[d.area.trim(), 'now', embed ? PLATFORM_NAME[embed.platform] : ''].filter(Boolean).join(' · ')}</small>
              </span>
              <span className="f-solve" aria-hidden="true"><Icon name="bolt" size={18} />Solve</span>
            </header>
            <div className="f-media em">
              {embed ? <EmbedPlayer key={embed.url} e={embed} title={title || 'Preview'} /> : (
                <div className="em-box wide" style={{ aspectRatio: '16 / 9' }}><div className="em-thumb"><span className="em-badge"><Icon name="link" size={32} /><b>Paste a link</b></span></div></div>
              )}
            </div>
            <div className="f-text">
              <p className="f-title">{title || 'Your title'}</p>
              {d.text.trim() && <p className="f-quote">{d.text.trim()}</p>}
            </div>
          </div>
        </section>
      </form>
    </ProShell>
  );
}

/** After Share: it is in the feed. One button to see it, one to share it everywhere else. */
function Shared({ p, onAgain }: { p: StoredProblem; onAgain: () => void }) {
  const url = typeof location === 'undefined' ? '' : `${location.origin}/post/${p.id}`;
  const out = () => {
    const text = `${p.title} — on Echo`;
    if (navigator.share) { navigator.share({ title: 'Echo', text, url }).catch(() => {}); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener,noreferrer');
  };
  return (
    <section className="n-wrap pp-done" aria-live="polite">
      <span className="j-ic" aria-hidden="true"><Icon name="check" size={64} /></span>
      <h2 className="n-title">In the feed</h2>
      <Link href={'/post/' + p.id} className="n-post"><Icon name="eye" size={20} />See post</Link>
      <div className="pp-acts">
        <button type="button" className="e-btn" onClick={out}><Icon name="share" size={18} />Share everywhere</button>
        <button type="button" className="e-btn" onClick={onAgain}><Icon name="plus" size={18} />New post</button>
      </div>
    </section>
  );
}
