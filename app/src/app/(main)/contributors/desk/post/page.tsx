'use client';
import { primaryAction } from '@/lib/actions';
import { loadPro } from '@/pro/earn';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { postEvents, record } from '@/automation/outbox';
import { PLATFORM_NAME, ratioLabel } from '@/lib/embed';
import { CATEGORIES, loadMine, saveMine, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI, guessCategory } from '@/lib/report';
import { checkLink, clearDraft, EMPTY_DRAFT, loadDraft, makeLinkPost, saveDraft, TITLE_MAX, TITLE_MIN, type LinkDraft } from '@/pro/post';
import { ProShell, useMe } from '@/pro/ProShell';
import { EmbedPlayer } from '@/ui/Embed';
import { Glyph } from '@/ui/Glyph';
import { Icon } from '@/ui/Icon';
import { Verified } from '@/ui/Verified';

/**
 * Pro dashboard, Post tab, like the big apps: paste a link, the post shows at once in its own player and shape,
 * the title comes from the platform, Oasis picks the topic and the place is yours. One box to check, then Share.
 */
export default function ProPost() {
  const me = useMe();
  const [d, setD] = useState<LinkDraft>(EMPTY_DRAFT);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<{ field: keyof LinkDraft | ''; message: string }>({ field: '', message: '' });
  const [done, setDone] = useState<StoredProblem | null>(null);
  const [edit, setEdit] = useState<'' | 'topic' | 'area'>('');
  const [from, setFrom] = useState('');
  const auto = useRef('');

  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved draft once from the browser after load
  useEffect(() => { setD(loadDraft()); setReady(true); }, []);
  useEffect(() => { if (ready) saveDraft(d); }, [d, ready]);
  const set = (p: Partial<LinkDraft>) => { setD((x) => ({ ...x, ...p })); setErr({ field: '', message: '' }); };

  const link = d.link.trim() ? checkLink(d.link) : null;
  const embed = link?.ok ? (d.ratio ? { ...link.embed, ratio: d.ratio } : link.embed) : null;
  const key = embed?.url ?? '';

  // The title comes from the platform (its public oEmbed, read by Echo's server). The contributor can change it.
  useEffect(() => {
    if (!key) return;
    let on = true;
    fetch('/api/embed?url=' + encodeURIComponent(key)).then((r) => (r.ok ? r.json() : null)).then((j: { title?: string; ratio?: number } | null) => {
      if (!on || !j) return;
      // The real shape of the video, so the preview and the feed fit it (9:16, 16:9, 4:3, 1:1…).
      if (j.ratio) setD((x) => ({ ...x, ratio: j.ratio }));
      if (!j.title) return;
      setD((x) => (x.title.trim() === '' || x.title === auto.current ? { ...x, title: j.title! } : x));
      auto.current = j.title;
      setFrom(j.title);
    }).catch(() => {});
    return () => { on = false; };
  }, [key]);

  const area = d.area || me?.location || '';
  const guessed = guessCategory(d.title);
  const cat: Category = d.topic || guessed;
  const catLabel = CATEGORIES.find((c) => c.id === cat)?.label ?? 'Other';
  const title = d.title.trim();

  const paste = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) set({ link: t.trim() }); } catch { /* the browser said no; typing still works */ }
  };
  const share = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!me) return;
    const r = makeLinkPost({ ...d, area }, { name: me.name, verified: me.verified });
    if (!r.ok) { setErr({ field: r.field, message: r.message }); return; }
    if (loadPro() && r.post.source) r.post.source.pro = true;
    saveMine([r.post, ...loadMine()]);
    record(postEvents(r.post.id, r.post, r.post.at), r.post.title, r.post.at);
    clearDraft();
    auto.current = ''; setFrom('');
    setD(EMPTY_DRAFT);
    setDone(r.post);
  };

  if (done) return <ProShell><Shared p={done} onAgain={() => setDone(null)} /></ProShell>;

  // Step 1: only the link.
  if (!embed) return (
    <ProShell>
      <section className="pp-start" aria-label="New post">
        <span className="j-ic" aria-hidden="true"><Icon name="link" size={56} /></span>
        <h2 className="n-title">Paste a link</h2>
        <label className="pp-link big">
          <input value={d.link} onChange={(e) => set({ link: e.target.value, ratio: undefined })} inputMode="url" autoComplete="off" spellCheck={false} autoFocus
            placeholder="https://…" aria-label="Link" aria-invalid={!!link && !link.ok} aria-describedby="pp-hint" />
          <button type="button" className="e-btn pri sm" onClick={paste}>Paste</button>
        </label>
        <p className="pp-hint" id="pp-hint">{link && !link.ok ? link.message : 'YouTube, TikTok, Instagram, Facebook, X, Threads'}</p>
        <div className="pp-or"><span>or post your own</span></div>
        <Link href="/new" className="e-btn"><Icon name="camera" size={18} />Photo or text</Link>
      </section>
    </ProShell>
  );

  // Step 2: the post as it will look, one box, Share.
  const bad = (f: keyof LinkDraft) => (err.field === f ? { 'aria-invalid': true, 'aria-describedby': 'pp-err' } : {});
  return (
    <ProShell wide>
      <form className="pp" onSubmit={share} noValidate>
        <section className="pp-prev" aria-label="Preview">
          <div className="f-card pp-card">
            <header className="f-head">
              <span className="f-av" aria-hidden="true"><Glyph e={CAT_EMOJI[cat]} size={22} /></span>
              <span className="f-who">
                <b><span className="f-by">{me?.name ?? 'You'}{me?.verified && <Verified size={14} />}</span></b>
                <small>{[area, 'now', PLATFORM_NAME[embed.platform]].filter(Boolean).join(' · ')}</small>
              </span>
              {(() => { const a = primaryAction({ id: 'preview', at: 0, title: title || '', body: '', category: cat, origin: 'social' }); return <span className="f-solve" aria-hidden="true"><Icon name={a.icon} size={18} />{a.label}</span>; })()}
            </header>
            <div className="f-media em"><EmbedPlayer key={embed.url} e={embed} title={title || PLATFORM_NAME[embed.platform]} /></div>
          </div>
        </section>

        <section className="pp-form" aria-label="Post details">
          <div className="pp-got">
            <Icon name="check" size={18} /><b>{PLATFORM_NAME[embed.platform]}</b><span className="e-pill">{ratioLabel(embed)}</span>
            <button type="button" className="pp-x" onClick={() => { auto.current = ''; setFrom(''); set({ link: '', title: '', ratio: undefined }); }}>Change link</button>
          </div>
          <label className="pp-f">
            <span className="pp-l">Caption <small>{title.length}/{TITLE_MAX}</small></span>
            <textarea className="pp-in" rows={3} value={d.title} maxLength={TITLE_MAX + 20} onChange={(e) => set({ title: e.target.value })}
              placeholder="What problem does it show or solve?" aria-label="Caption" {...bad('title')} />
            {from && title === from && <small className="pp-hint">Title from {PLATFORM_NAME[embed.platform]}. Change it if you like.</small>}
          </label>
          <div className="pp-chips" role="group" aria-label="Details">
            <button type="button" className="pp-chip" aria-expanded={edit === 'topic'} onClick={() => setEdit(edit === 'topic' ? '' : 'topic')}>
              <Glyph e={CAT_EMOJI[cat]} />{catLabel}<small>{d.topic ? '' : 'by Oasis'}</small>
            </button>
            <button type="button" className="pp-chip" aria-expanded={edit === 'area'} onClick={() => setEdit(edit === 'area' ? '' : 'area')}>
              <Icon name="pin" size={18} />{area || 'Add place'}
            </button>
          </div>
          {edit === 'topic' && (
            <div className="pe-topics" role="group" aria-label="Choose a topic">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" className={'e-btn sm' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id}
                  onClick={() => { set({ topic: c.id === guessed ? '' : c.id }); setEdit(''); }}>
                  <Glyph e={CAT_EMOJI[c.id]} />{c.label}
                </button>
              ))}
            </div>
          )}
          {edit === 'area' && (
            <label className="pp-link"><Icon name="pin" size={20} />
              <input value={d.area} autoFocus maxLength={40} onChange={(e) => set({ area: e.target.value })} placeholder={me?.location || 'Huye, Kigali…'} aria-label="Place" {...bad('area')} />
            </label>
          )}
          {err.message && <p className="c-err" id="pp-err" role="alert">{err.message}</p>}
          <button type="submit" className="n-post" disabled={title.length < TITLE_MIN}><Icon name="send" size={20} />Share</button>
          <p className="n-note"><Icon name="shield" size={16} />No phone numbers or emails. Draft saved on this phone.</p>
        </section>
      </form>
    </ProShell>
  );
}

/** After Share: it is in the feed. One button to see it, one to share it everywhere else. */
function Shared({ p, onAgain }: { p: StoredProblem; onAgain: () => void }) {
  const url = typeof location === 'undefined' ? '' : `${location.origin}/post/${p.id}`;
  const out = () => {
    const text = `${p.title} — on Tornship`;
    if (navigator.share) { navigator.share({ title: 'Tornship', text, url }).catch(() => {}); return; }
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
