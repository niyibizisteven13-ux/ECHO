'use client';
/* eslint-disable @next/next/no-img-element -- photos are local data URLs; next/image cannot optimise them */
import { useEffect, useState } from 'react';
import { creditName, creditOrigin } from '@/accounts/types';
import { postEvents, record } from '@/automation/outbox';
import { cardInk, cardVar, savePhoto, savePhotos, type Media } from '@/lib/media';
import { ARTICLE_MIN } from '@/lib/article';
import { RATIOS } from '@/lib/embed';
import { readLink } from './LinkArticle';
import { loadPro } from '@/pro/earn';
import { useLocal } from '@/lib/bus';
import { autoCheck } from '@/lib/safety';
import { bakePhoto, loadImage } from '@/lib/photoEdit';
import { CATEGORIES, loadMine, saveMine, type Category } from '@/lib/problems';
import { CAT_EMOJI, guessCategory } from '@/lib/report';
import { loadContact } from '@/lib/contact';
import { OFFER_LABEL, PITCH_WARNING, type OfferKind } from '@/lib/offers';
import { hasPhone } from '@/lib/privacy';
import type { Draft } from '@/lib/draft';
import { useAccount } from '@/ui/hooks';
import { Icon } from '@/ui/Icon';
import { Glyph } from '@/ui/Glyph';
import { ACTIONS, cleanGoalText, GOAL_TEXT_MAX, GOALS, type Goal } from '@/lib/actions';
import { badMentions, parseMentions } from '@/lib/mentions';
import { parseDoc } from '@/lib/doc';
import { useT } from '@/i18n';
import { cleanTerms, DEAL_HINT, DEAL_KINDS, DEAL_LABEL, LIMITS } from '@/brain/deal';

/** How many document links a post can carry. */
const DOC_MAX = 3;

/** Step 3, like Instagram's last screen: caption, location, topic, then Share. */
export function ShareStep({ d, set, onBack, onDone }: {
  d: Draft; set: (p: Partial<Draft>) => void; onBack: () => void; onDone: (id: string, askContact: boolean) => void;
}) {
  const account = useAccount();
  const canCredit = !!account?.org;
  const isPro = !!useLocal(loadPro, null) && !!account;
  const asPro = isPro && d.asPro !== false;
  const [err, setErr] = useState('');
  const [final, setFinal] = useState<string | null>(null);
  const [topics, setTopics] = useState(false);
  const many = d.mode === 'photo' && (d.photos?.length ?? 0) > 1;
  const photo = d.mode === 'photo' && !!d.photo && !many;
  const [shape, setShape] = useState(1);
  const link = d.mode === 'link' ? readLink(d.url, d.ratio) : null;

  // The edited photo, redrawn once (crop and filter written into the pixels; no EXIF).
  useEffect(() => {
    let on = true;
    if (photo && d.photo) loadImage(d.photo).then((i) => { if (on) setFinal(bakePhoto(i, d.edits)); }).catch(() => { if (on) setFinal(d.photo); });
    return () => { on = false; };
  }, [photo, d.photo, d.edits]);

  // The finished photo's shape, so the feed shows it at its own size without a jump.
  const [photoRatio, setPhotoRatio] = useState(0);
  useEffect(() => {
    let on = true;
    if (final) loadImage(final).then((i) => { if (on && i.naturalHeight) setPhotoRatio(Math.round((i.naturalWidth / i.naturalHeight) * 1000) / 1000); }).catch(() => {});
    return () => { on = false; };
  }, [final]);

  // A collection takes the first photo's shape (never cropped).
  useEffect(() => {
    let on = true;
    if (many && d.photos[0]) loadImage(d.photos[0]).then((i) => { if (on && i.naturalHeight) setShape(i.naturalWidth / i.naturalHeight); }).catch(() => {});
    return () => { on = false; };
  }, [many, d.photos]);

  const guessed = guessCategory(d.mode === 'article' ? `${d.text} ${d.body.slice(0, 600)}` : d.text);
  const cat: Category = d.topic || guessed;
  const label = CATEGORIES.find((c) => c.id === cat)?.label ?? 'Other';
  const known = d.topic !== '' || d.text.trim().length > 3;
  const { needs } = d;
  const t = useT();
  const goal = d.goal ?? '';
  const docs = d.docs ?? [];
  const [docIn, setDocIn] = useState('');
  const [docErr, setDocErr] = useState('');
  const bad = badMentions(d.mentions ?? '');
  // "+": the poster's own choice. It works like Act, with their word on the button.
  const [adding, setAdding] = useState(false);
  const goalText = d.goalText ?? '';
  const own = adding || goalText !== '';
  const pickGoal = (g: Goal) => { setAdding(false); set(goal === g && !own ? { goal: '', goalText: '', pitch: false } : { goal: g, goalText: '', pitch: g === 'invest' }); };
  const pickOwn = () => { if (own) { setAdding(false); set({ goal: '', goalText: '', pitch: false }); } else { setAdding(true); set({ goal: 'act', pitch: false }); } };
  const addDoc = () => {
    const doc = parseDoc(docIn);
    if (!doc) { setDocErr(t('post.doc_bad')); return; }
    if (docs.includes(doc.url)) { setDocIn(''); return; }
    set({ docs: [...docs, doc.url].slice(0, DOC_MAX) });
    setDocIn(''); setDocErr('');
  };

  const post = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const auto = autoCheck(`${d.text} ${d.body ?? ''} ${d.uses} ${d.proof}`);
    if (!auto.ok) { setErr(auto.message); return; }
    // The post checks (phone, danger, too short) load on Share, so Post opens fast.
    const { makeReport } = await import('@/lib/makeReport');
    const res = makeReport({ text: d.text, area: d.area, saw: d.saw });
    if (!res.ok) { setErr(res.message); return; }
    const url = d.link.trim();
    const credit = d.credit && canCredit;
    if (credit && url && !/^https:\/\/[^\s]+$/.test(url)) { setErr('Link must start with https://'); return; }
    if (own && !cleanGoalText(goalText)) { setErr(t('post.own_bad')); return; }
    if (d.pitch && hasPhone(`${d.uses} ${d.proof}`)) { setErr('Please remove phone numbers. Tornship never stores them.'); return; }
    if (photo && !final) { setErr('One moment, the photo is still being made.'); return; }
    if (d.mode === 'article' && d.body.trim().length < ARTICLE_MIN) { setErr('Write a little more in the article.'); return; }
    if (d.mode === 'article' && (hasPhone(d.body) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(d.body))) { setErr('Remove phone numbers and emails from the article. Tornship never shows them.'); return; }
    if (docIn.trim()) { setErr(t('post.doc_unadded')); return; }
    if (d.mode === 'link' && !link?.embed && !link?.doc) { setErr('Use one public video or post link, or a document link.'); return; }
    const pitched = d.pitch ? {
      ask: needs.includes('money') ? Math.min(50000000, Math.max(0, Math.round(+d.ask.replace(/\D/g, '') || 0))) : 0,
      uses: needs.includes('money') ? d.uses.split('\n').map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 4) : [],
      needs: needs.length ? needs : (['skills'] as OfferKind[]),
      proof: d.proof.trim().slice(0, 120) || undefined,
      // The founder's terms. Left empty, the Invest page shows Oasis's pick for the stage.
      deal: needs.includes('money') && d.deal ? cleanTerms({ kind: d.deal, months: +(d.dealN ?? ''), pct: +(d.dealN ?? '') }) : undefined,
    } : undefined;
    let media: Media | undefined = d.mode === 'text' ? { kind: 'text', bg: d.bg } : undefined;
    if (photo && final) media = savePhoto(res.post.id, final) ? { kind: 'photo', ratio: photoRatio || undefined } : undefined;
    if (many) {
      if (!savePhotos(res.post.id, d.photos)) { setErr('This phone is full. Pick fewer photos.'); return; }
      media = { kind: 'photos', n: Math.min(d.photos.length, 10), ratio: shape };
    }
    if (link?.embed) media = { kind: 'embed', embed: RATIOS.some(([x]) => x === d.ratio) ? { ...link.embed, ratio: d.ratio } : { ...link.embed, ratio: undefined } };
    if (link?.doc) media = { kind: 'doc', doc: link.doc };
    if (d.mode === 'article') media = { kind: 'article', body: d.body.trim() };
    const mentions = parseMentions(d.mentions ?? '', d.text);
    const attached = docs.map(parseDoc).filter((x) => x !== null).slice(0, DOC_MAX);
    // Posts are made as yourself: the name on your profile shows on the post.
    const base = {
      ...res.post, category: cat, media, pitch: pitched,
      ...(account ? { anon: false, by: { name: account.name.slice(0, 60), verified: account.verified || undefined } } : {}),
      goal: goal && (goal !== 'invest' || pitched) ? goal : undefined,
      goalText: own && goal === 'act' ? cleanGoalText(goalText) ?? undefined : undefined,
      mentions: mentions.length ? mentions : undefined,
      docs: attached.length ? attached : undefined,
    };
    const p = credit && account
      ? { ...base, anon: false, origin: creditOrigin(account), source: { name: creditName(account), url: url || undefined, pro: asPro || undefined } }
      : asPro && account ? { ...base, anon: false, source: { name: creditName(account), pro: true } }
      : base;
    saveMine([p, ...loadMine()]);
    record(postEvents(p.id, p, p.at), p.title, p.at);
    // Oasis starts at once, on the server: reads the video, researches it and plans Solve. The person does not wait.
    void import('@/lib/postPlan').then((m) => m.planOnPost(p));
    // Once: where Echo's bot sends replies and updates about this post.
    onDone(p.id, !loadContact());
  };

  return (
    <form className="c-wrap" onSubmit={post}>
      <header className="c-top">
        <button type="button" className="c-ib" aria-label="Back" onClick={onBack}><Icon name="back" size={22} /></button>
        <h1>New post</h1>
        <span />
      </header>
      <div className="c-row">
        <div className="c-thumb" aria-hidden="true" style={d.mode === 'text' ? { background: cardVar(d.bg), color: cardInk(d.bg) } : undefined}>
          {photo ? (final ? <img src={final} alt="" /> : null) : many ? <img src={d.photos[0]} alt="" />
            : d.mode === 'link' ? <Icon name={link?.doc ? 'evidence' : 'play'} size={32} />
            : d.mode === 'article' ? <Icon name="book" size={32} /> : <span>{d.text}</span>}
        </div>
        <textarea className="c-text" value={d.text} maxLength={400} rows={5} autoFocus aria-label="Write a caption"
          placeholder={d.mode === 'article' ? 'Title' : 'Write a caption: what is the problem?'} onChange={(e) => { set({ text: e.target.value }); setErr(''); }} />
      </div>
      <fieldset className="c-goal">
        <legend>{t('post.goal')}</legend>
        <div className="c-goals">
          {GOALS.map((g) => {
            const on = goal === g && !own;
            return (
              <button key={g} type="button" className={'c-gl' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { pickGoal(g); setErr(''); }}>
                <Icon name={ACTIONS[g].icon} size={22} /><b>{ACTIONS[g].label}</b>
              </button>
            );
          })}
          <button type="button" className={'c-gl c-own' + (own ? ' on' : '')} aria-pressed={own} aria-label={t('post.own')} onClick={() => { pickOwn(); setErr(''); }}>
            <Icon name="plus" size={22} />
          </button>
        </div>
        {own && (
          <label className="c-ownin">
            <input value={goalText} maxLength={GOAL_TEXT_MAX} autoFocus aria-label={t('post.own')} placeholder={t('post.own_ph')}
              onChange={(e) => { set({ goalText: e.target.value, goal: 'act', pitch: false }); setErr(''); }} />
            <small aria-hidden="true">{goalText.length}/{GOAL_TEXT_MAX}</small>
          </label>
        )}
        <p className="c-hint">{own ? t('post.own_hint') : goal === 'invest' ? t('post.goal_invest') : goal ? ACTIONS[goal].hint : t('post.goal_none')}</p>
      </fieldset>
      <ul className="c-list">
        <li><label className="c-opt"><span aria-hidden="true"><Icon name="pin" size={22} /></span><input value={d.area} maxLength={40} aria-label="Add location" placeholder="Add location" onChange={(e) => set({ area: e.target.value })} /></label></li>
        <li>
          <button type="button" className="c-opt" aria-expanded={topics} onClick={() => setTopics(!topics)}>
            <span aria-hidden="true"><Glyph e={known ? CAT_EMOJI[cat] : '🏷️'} /></span>Topic: {known ? label : '…'}<small>{d.topic ? 'You chose' : 'by Oasis'}</small>
          </button>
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
        </li>
        <li><button type="button" className={'c-opt' + (d.saw ? ' on' : '')} aria-pressed={d.saw} onClick={() => set({ saw: !d.saw })}><span aria-hidden="true"><Icon name="eye" size={22} /></span>I saw it, not mine</button></li>
        {isPro && account && !d.credit && (
          <li><button type="button" className={'c-opt' + (asPro ? ' on' : '')} aria-pressed={asPro} onClick={() => set({ asPro: !asPro })}>
            <span aria-hidden="true" className="c-pro">PRO</span>As {creditName(account)}</button></li>
        )}
        {canCredit && account && (
          <li><button type="button" className={'c-opt' + (d.credit ? ' on' : '')} aria-pressed={d.credit} onClick={() => set({ credit: !d.credit })}>
            <span aria-hidden="true"><Icon name="building" size={22} /></span>As {creditName(account)}</button></li>
        )}
        {d.credit && canCredit && (
          <li><label className="c-opt"><span aria-hidden="true"><Icon name="link" size={22} /></span><input value={d.link} maxLength={300} inputMode="url" aria-label="Source link" placeholder="Source link (https://…)" onChange={(e) => { set({ link: e.target.value }); setErr(''); }} /></label></li>
        )}
        <li><label className="c-opt"><span aria-hidden="true"><Icon name="users" size={22} /></span><input value={d.mentions ?? ''} maxLength={160} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          aria-label={t('post.tag')} placeholder={t('post.tag_ph')} onChange={(e) => { set({ mentions: e.target.value }); setErr(''); }} /></label>
          {bad.length > 0 && <p className="c-hint" role="status">{t('post.tag_bad', { w: bad[0] })}</p>}
        </li>
        <li className="c-docs">
          <div className="c-opt"><span aria-hidden="true"><Icon name="evidence" size={22} /></span>
            <input value={docIn} maxLength={400} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} disabled={docs.length >= DOC_MAX}
              aria-label={t('post.doc')} placeholder={docs.length >= DOC_MAX ? t('post.doc_full') : t('post.doc_ph')}
              onChange={(e) => { setDocIn(e.target.value); setDocErr(''); setErr(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDoc(); } }} />
            {docIn.trim() && <button type="button" className="c-add" onClick={addDoc}>{t('post.doc_add')}</button>}
          </div>
          {docErr && <p className="c-hint err" role="alert">{docErr}</p>}
          {docs.length > 0 && (
            <ul className="c-doclist" aria-label={t('post.docs')}>
              {docs.map((u) => { const x = parseDoc(u); return x && (
                <li key={u}><Icon name="evidence" size={18} /><span><b>{x.name}</b><small>{x.type} · {x.host}</small></span>
                  <button type="button" className="c-ib" aria-label={t('post.doc_remove', { name: x.name })} onClick={() => set({ docs: docs.filter((y) => y !== u) })}><Icon name="close" size={18} /></button></li>
              ); })}
            </ul>
          )}
        </li>
        {d.pitch && <>
          <li><div className="c-opt pe-wrap-row" role="group" aria-label="What do you need?">
            {(Object.keys(OFFER_LABEL) as OfferKind[]).map((k) => <button key={k} type="button" className={'e-btn sm' + (needs.includes(k) ? ' on' : '')} aria-pressed={needs.includes(k)} onClick={() => set({ needs: needs.includes(k) ? needs.filter((x) => x !== k) : [...needs, k] })}>{OFFER_LABEL[k]}</button>)}
          </div></li>
          {needs.includes('money') && <>
            <li><label className="c-opt"><span aria-hidden="true"><Icon name="money" size={22} /></span><input value={d.ask} inputMode="numeric" aria-label="How much to start, in RWF" placeholder="How much to start? (RWF)" onChange={(e) => set({ ask: e.target.value.replace(/[^\d]/g, '').slice(0, 9) })} /></label></li>
            <li><label className="c-opt"><span aria-hidden="true"><Icon name="receipt" size={22} /></span><textarea value={d.uses} maxLength={240} rows={2} aria-label="What the money is for, one per line" placeholder="What is it for? One per line" onChange={(e) => { set({ uses: e.target.value }); setErr(''); }} /></label></li>
            <li className="c-deal">
              <div className="c-opt pe-wrap-row" role="group" aria-label={t('deal.pick')}>
                <b className="c-deal-h">{t('deal.pick')}</b>
                {DEAL_KINDS.map((k) => <button key={k} type="button" className={'e-btn sm' + (d.deal === k ? ' on' : '')} aria-pressed={d.deal === k} onClick={() => set({ deal: d.deal === k ? '' : k, dealN: '' })}>{DEAL_LABEL[k]}</button>)}
              </div>
              <p className="c-hint">{d.deal ? DEAL_HINT[d.deal] : t('deal.none')}</p>
              {d.deal && d.deal !== 'gift' && (
                <label className="c-opt"><span aria-hidden="true"><Icon name={d.deal === 'loan' ? 'calendar' : 'money'} size={22} /></span>
                  <input value={d.dealN ?? ''} inputMode="numeric" aria-label={t(d.deal === 'loan' ? 'deal.months' : d.deal === 'sales' ? 'deal.sales_pct' : 'deal.share_pct')}
                    placeholder={t(d.deal === 'loan' ? 'deal.months_ph' : d.deal === 'sales' ? 'deal.sales_ph' : 'deal.share_ph', { max: d.deal === 'loan' ? LIMITS.months[1] : d.deal === 'sales' ? LIMITS.sales[1] : LIMITS.share[1] })}
                    onChange={(e) => set({ dealN: e.target.value.replace(/[^\d]/g, '').slice(0, 2) })} /></label>
              )}
            </li>
          </>}
          <li><label className="c-opt"><span aria-hidden="true"><Icon name="check" size={22} /></span><input value={d.proof} maxLength={120} aria-label="Proof so far (optional)" placeholder="Proof so far (optional)" onChange={(e) => { set({ proof: e.target.value }); setErr(''); }} /></label></li>
        </>}
      </ul>
      {err && <p className="c-err" role="alert">{err}</p>}
      <p className="c-note"><Icon name="shield" size={16} />{d.credit && canCredit ? 'Your organization is shown.' : asPro ? 'Your name is shown, as a Pro.' : 'Name hidden.'} No faces or phone numbers. Photo location removed.{many ? ` ${d.photos.length} photos.` : ''}</p>
      <p className="c-note"><Icon name="bookmark" size={16} />Draft saved on this phone.</p>
      {d.pitch && <p className="c-note" role="note">{PITCH_WARNING}</p>}
      <button className="c-post" type="submit" disabled={d.text.trim().length < 8 || (d.pitch && needs.length === 0)}><Icon name="send" size={20} />{d.pitch ? 'Share pitch' : 'Share'}</button>
    </form>
  );
}
