'use client';
/* eslint-disable @next/next/no-img-element -- the poster's picture is a local data URL; next/image cannot optimise it */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { loadAdoptions, toggleAdopt } from '@/accounts/account';
import { toolsOf } from '@/accounts/types';
import { effectiveOrigin } from '@/evidence/score';
import { useLocal } from '@/lib/bus';
import { useT } from '@/i18n';
import { loadOffers, OFFER_LABEL, PITCH_WARNING } from '@/lib/offers';
import { loadMe, saveMe, type Category, type StoredProblem } from '@/lib/problems';
import { CAT_EMOJI } from '@/lib/report';
import { loadPic } from '@/lib/profilePics';
import { useAccount } from './hooks';
import { Verified } from './Verified';
import { Rating } from './Rating';
import dynamic from 'next/dynamic';
import { OasisMark } from '@/solve/OasisMark';
import { Icon } from './Icon';
import { Media } from './Media';
import { EmbedSource } from './EmbedStill';
import { ArticleBody } from './Post';
import { loadComments } from '@/lib/comments';
import { recordLine, reportedIds } from '@/lib/safety';
import { wantsProIntro } from '@/pro/intro';
import { PLATFORM_NAME } from '@/lib/embed';
import { loadAnalyses, verdictLabel } from '@/pro/analysis';
import { ago, usePost } from './usePost';
import { Em, Glyph } from '@/ui/Glyph';
import { actionsFor, type PostAction } from '@/lib/actions';
import { followUpAt, loadReports } from '@/lib/sent';
import { Sheet } from './Sheet';

/** What Oasis is asked first on a post, by the post's main action. */
const ASK: Record<PostAction['id'], string> = {
  report: 'Who is in charge of this, and what should my letter ask for?',
  invest: 'Is this idea worth backing? What should I check first?',
  start: 'Could this be a small business? What is the cheapest first test?',
  act: 'What can I do about this with people near me?',
  join: 'How can I take part in this challenge?',
  follow: 'What has this project done so far, and what comes next?',
  respond: 'What should my office do first about this?',
};

/** Downloaded on the first tap of a post's Oasis button. */
// Sheets open only on a tap, so they download then and the feed starts lighter.
const ProofSheet = dynamic(() => import('./sheets').then((m) => m.ProofSheet), { ssr: false });
const EvidenceSheet = dynamic(() => import('./sheets').then((m) => m.EvidenceSheet), { ssr: false });
const StorySheet = dynamic(() => import('./StorySheet').then((m) => m.StorySheet), { ssr: false });
const ReportSheet = dynamic(() => import('./Report').then((m) => m.ReportSheet), { ssr: false });
const CommentsSheet = dynamic(() => import('./Comments').then((m) => m.CommentsSheet), { ssr: false });
const OasisSheet = dynamic(() => import('./Oasis').then((m) => m.OasisSheet), { ssr: false });
/** Only phones that have not seen it download the Pro introduction. */
const ProIntro = dynamic(() => import('./ProIntro').then((m) => m.ProIntro), { ssr: false });

const short = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n));
const emojiOf = (p: StoredProblem) => CAT_EMOJI[(p.category as Category) ?? 'other'] ?? '📌';

function share(p: StoredProblem) {
  const url = `${location.origin}/post/${p.id}`;
  const text = `${p.title} — do you have this problem too?`;
  if (navigator.share) { navigator.share({ title: 'Tornship', text, url }).catch(() => {}); return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener,noreferrer');
}

/** After a Me too, Echo's bot (not the poster) asks the person how it affects them, once per post. Loaded on tap to keep Home light. */
async function botFollowUp(p: StoredProblem) {
  const o = await import('@/automation/reach');
  if (!o.planned(p.id, 'metoo_checkin')) o.record(o.metooEvents(p.id, p.title, Date.now()), p.title);
}

/** One post, like Instagram: who and where on top, the square picture, actions, then the words. */
export function Card({ p, full }: { p: StoredProblem; full?: boolean }) {
  const card = useRef<HTMLElement>(null);
  // "For you" moves posts already seen lower on the next visit.
  useEffect(() => {
    let off = () => {}, gone = false;
    void import('@/lib/seen').then((m) => { if (!gone) off = m.watchSeen(card.current, p.id); });
    return () => { gone = true; off(); };
  }, [p.id]);
  const { mine, ev, origin } = usePost(p);
  const router = useRouter();
  const [sheet, setSheet] = useState<'proof' | 'add' | 'story' | 'comments' | 'ways' | 'report' | null>(null);
  const comments = useLocal(() => loadComments(p.id).length, 0, [p.id]);
  const [oasis, setOasis] = useState(false);
  const offers = useLocal(() => loadOffers(p.id), [], [p.id]);
  const account = useAccount();
  // Posts made on this phone are the person's own, also those shared before sign-in existed: show their name and picture.
  const own = !p.sample && !p.source && (!p.by || (!!account && p.by.name === account.name.slice(0, 60)));
  const name = p.source?.name || p.by?.name || (own && account ? account.name : undefined);
  const pic = useLocal(() => (own ? loadPic('photo') : null), null, [own]);
  const tools = toolsOf(account);
  const adopted = useLocal(() => loadAdoptions(p.id), [], [p.id]);
  const analyses = useLocal(() => loadAnalyses(p.id), [], [p.id]);
  const mineOn = !!account && adopted.some((x) => x.by === (account.org || account.name));
  const reports = useLocal(() => loadReports(p.id), [], [p.id]);
  // The main button fits the post: Report a broken pipe, Invest in a pitch, Start a business, Act together.
  const ways = actionsFor(p, account?.roles ?? []).filter((a) => a.id !== 'respond' || !!account);
  const main = ways[0];
  const run = (a: PostAction) => {
    setSheet(null);
    if (a.id === 'report') router.push('/report/' + p.id);
    else if (a.id === 'invest') router.push('/invest/' + p.id);
    else if (a.id === 'respond') { if (account) toggleAdopt(p.id, account); }
    else if (a.id === 'follow') saveMe(p.id, { ...loadMe(p.id), saved: !loadMe(p.id).saved });
    else router.push('/solve/' + p.id);
  };
  const mainLabel = main.id === 'respond' && mineOn ? 'On it' : main.id === 'follow' && mine.saved ? 'Following' : main.label;
  const [burst, setBurst] = useState(0);
  const last = useRef(0);
  const metoo = () => {
    const on = !loadMe(p.id).experienced;
    saveMe(p.id, { ...loadMe(p.id), experienced: on });
    if (on) void botFollowUp(p);
  };
  const tap = () => {
    const t = Date.now();
    if (t - last.current < 300) { if (!loadMe(p.id).experienced) metoo(); setBurst((b) => b + 1); }
    last.current = t;
  };
  const unconfirmed = origin === 'community' && effectiveOrigin(origin, ev) === 'community';
  const time = ago(p.at);
  const embed = p.media?.kind === 'embed' ? p.media.embed : null;
  const kind = p.media?.kind;
  // These keep their own shape (a collection, a document, an article), never squeezed into a square.
  const free = kind === 'photo' || kind === 'photos' || kind === 'doc' || kind === 'article';
  return (
    <article ref={card} className="f-card" aria-label={p.title} tabIndex={-1}>
      <header className="f-head">
        <span className="f-av" aria-hidden="true">{pic ? <img src={pic} alt="" /> : name ? <b>{initials(name)}</b> : <Glyph e={emojiOf(p)} size={22} />}</span>
        <span className="f-who">
          <b>{name ? <span className="f-by"><span className="f-nm">{name}</span>{(p.source ? p.source.verified : p.by?.verified) && <Verified size={14} />}</span> : <>Someone in {p.area || 'Rwanda'}</>}</b>
          <small>{[p.source?.pro ? 'Pro' : '', name ? p.area : '', time, embed ? PLATFORM_NAME[embed.platform] : '', p.sample ? 'Sample' : '', unconfirmed ? 'Unconfirmed' : '', p.source && !p.sample && !p.source.verified ? 'Not verified' : ''].filter(Boolean).join(' · ') || 'Report'}</small>
        </span>
        <button type="button" className="f-solve" data-k="act" aria-pressed={main.id === 'respond' ? mineOn : main.id === 'follow' ? mine.saved : undefined} onClick={() => run(main)}><Icon name={mainLabel === main.label ? main.icon : 'check'} size={18} />{mainLabel}</button>
        <button type="button" className="f-more-btn" aria-label="More" onClick={() => setSheet('ways')}><Icon name="more" size={22} /></button>
      </header>

      <div className={'f-media' + (embed ? ' em' : '') + (free ? ' free ' + kind : '')} onClick={embed || kind === 'doc' ? undefined : tap}>
        <Media p={p} live />
        {burst > 0 && <span key={burst} className="f-burst" aria-hidden="true"><Glyph e="🙋" /></span>}
      </div>

      <div className="f-acts">
        <button type="button" data-k="metoo" className={'f-act' + (mine.experienced ? ' on' : '')} aria-pressed={mine.experienced} aria-label={`Me too, ${ev.affected}`} onClick={metoo}>
          <span aria-hidden="true"><Glyph e="🙋" /></span><b>{short(ev.affected)}</b>
        </button>
        <Rating p={p} mine={mine} />
        <button type="button" data-k="comments" className="f-act" aria-label={`Comments, ${comments}`} onClick={() => setSheet('comments')}>
          <span aria-hidden="true"><Icon name="chat" size={24} /></span>{comments > 0 && <b>{short(comments)}</b>}
        </button>
        <button type="button" className="f-act" aria-label={`Proof, ${ev.wouldPay} would pay`} onClick={() => setSheet('proof')}>
          <span aria-hidden="true"><Glyph e="💵" /></span><b>{short(ev.wouldPay)}</b>
        </button>
        <button type="button" className="f-act" aria-label="Share" onClick={() => share(p)}><span aria-hidden="true"><Glyph e="↗️" /></span></button>
        <button type="button" data-k="oasis" className="f-act f-oa" aria-label="Ask Oasis about this" onClick={() => setOasis(true)}><OasisMark size={24} /></button>
        {tools.has('story') && <button type="button" className="f-act" aria-label="Story kit" onClick={() => setSheet('story')}><span aria-hidden="true"><Glyph e="📰" /></span></button>}
        {tools.has('adopt') && account && (
          <button type="button" className={'f-act' + (mineOn ? ' on' : '')} aria-pressed={mineOn} aria-label="We're on it" onClick={() => toggleAdopt(p.id, account)}>
            <span aria-hidden="true"><Glyph e="🤝" /></span>
          </button>
        )}
        <button type="button" data-k="save" className={'f-act end' + (mine.saved ? ' on' : '')} aria-pressed={mine.saved} aria-label="Save" onClick={() => saveMe(p.id, { ...loadMe(p.id), saved: !loadMe(p.id).saved })}>
          <span aria-hidden="true"><Glyph e="🔖" /></span>
        </button>
      </div>

      {adopted.length > 0 && (
        <p className="f-on"><span aria-hidden="true"><Em>{"🤝 "}</Em></span>{adopted.map((a, i) => <span key={a.by}>{i > 0 && ', '}{a.by}{a.verified && <Verified size={14} />}</span>)} {adopted.length > 1 ? 'are' : 'is'} on it
          {adopted.some((a) => !a.verified) && <small> · not verified</small>}</p>
      )}
      {reports.length > 0 && (
        <p className="f-on f-an"><Icon name="building" size={16} /><span>Reported to {reports.map((r) => r.name).filter(Boolean).join(', ')}<small> · by you · follow up {new Date(followUpAt(Math.max(...reports.map((r) => r.at)))).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small></span></p>
      )}
      {analyses.length > 0 && (
        <p className="f-on f-an"><Icon name="evidence" size={16} /><span>{analyses[0].by}{analyses[0].verified && <Verified size={14} />}: <b>{verdictLabel(analyses[0].verdict)}</b>
          {analyses[0].text && <> · {analyses[0].text}</>}{analyses.length > 1 && <small> · {analyses.length - 1} more</small>}</span></p>
      )}
      <div className="f-text">
        <h2 className={'f-title' + (kind === 'article' || kind === 'doc' ? ' e-sr' : '')}>{p.title}</h2>
        {kind === 'article' && p.media?.kind === 'article' && <ArticleBody body={p.media.body} full={full} />}
        {kind !== 'article' && (p.quote || p.body) && <Caption text={p.quote ? `“${p.quote}”` : p.body!} open={full} />}
        {embed && <EmbedSource e={embed} />}
        {(p.mentions?.length ?? 0) > 0 && <p className="f-tags"><span>With</span>{p.mentions!.map((m) => <b key={m}>@{m}</b>)}</p>}
        {(p.docs?.length ?? 0) > 0 && (
          <ul className="f-docs" aria-label="Documents">
            {p.docs!.map((d) => (
              <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer nofollow"><Icon name="evidence" size={18} /><span><b>{d.name}</b><small>{d.type} · {d.host}</small></span></a></li>
            ))}
          </ul>
        )}
      </div>

      {p.pitch && (
        <section className="f-pitch" aria-label="Pitch">
          <div className="f-pitch-h"><b>Pitch</b>{offers.length > 0 && <span className="e-pill">{offers.length} {offers.length === 1 ? 'offer' : 'offers'}</span>}</div>
          {p.pitch.ask > 0 && <p className="ask"><b>RWF {p.pitch.ask.toLocaleString('en-US')}</b> to start</p>}
          {p.pitch.uses.length > 0 && <ul>{p.pitch.uses.map((u) => <li key={u}>{u}</li>)}</ul>}
          <p className="nd">Needs: {p.pitch.needs.map((n) => OFFER_LABEL[n]).join(', ')}{p.pitch.proof ? ` · Proof: ${p.pitch.proof}` : ''}</p>
          <small>{PITCH_WARNING}</small>
          {!p.sample && <small className="f-record"><Icon name="clock" size={14} />{recordLine(p.at)}</small>}
          <Link href={'/invest/' + p.id} className="e-btn pri wide"><Icon name="handshake" size={18} />See Oasis brief</Link>
        </section>
      )}

      {oasis && <OasisSheet screen={'/post/' + p.id} auto={ASK[main.id]} onClose={() => setOasis(false)} />}
      {sheet === 'proof' && <ProofSheet p={p} onAdd={() => setSheet('add')} onClose={() => setSheet(null)} />}
      {sheet === 'add' && <EvidenceSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'story' && <StorySheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'report' && <ReportSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'comments' && <CommentsSheet p={p} onClose={() => setSheet(null)} />}
      {sheet === 'ways' && (
        <Sheet title="Ways to act" sub={p.title} onClose={() => setSheet(null)}>
          <ul className="wy-list">
            {ways.map((a, i) => (
              <li key={a.id}><button type="button" className={'wy-opt' + (i === 0 ? ' first' : '')} onClick={() => run(a)}>
                <span className="wy-ic"><Icon name={a.icon} size={20} /></span><span><b>{a.label}</b><small>{a.hint}</small></span>
              </button></li>
            ))}
            <li><button type="button" className="wy-opt" onClick={() => setSheet('report')}>
              <span className="wy-ic"><Icon name="flag" size={20} /></span><span><b>Report post</b><small>Spam, abuse, false, or a copied idea.</small></span>
            </button></li>
          </ul>
        </Sheet>
      )}
    </article>
  );
}

/** Where the Pro introduction sits: after the first two posts, so the feed opens with people's problems. */
const INTRO_AT = 2;

/** The feed: cards one under the other. `intro` lets Home show the Pro introduction once. */
export function Feed({ posts: all, intro = false }: { posts: StoredProblem[]; intro?: boolean }) {
  // Posts I reported are hidden from my feed at once.
  const gone = useLocal(() => reportedIds(), new Set<string>());
  const wants = useLocal(wantsProIntro, false);
  const [closed, setClosed] = useState(false);
  const posts = all.filter((p) => !gone.has(p.id));
  if (!posts.length) return <div className="e-empty"><b>No problems yet</b><Link href="/new" className="e-btn sm">Post</Link></div>;
  const at = Math.min(INTRO_AT, posts.length);
  const card = intro && wants && !closed ? <ProIntro key="pro-intro" onClose={() => setClosed(true)} /> : null;
  return <div className="f-list">{posts.slice(0, at).map((p) => <Card key={p.id} p={p} />)}{card}{posts.slice(at).map((p) => <Card key={p.id} p={p} />)}</div>;
}

/** A long caption shows two lines and "… more", like Instagram; a tap shows it all. */
function Caption({ text, open: always }: { text: string; open?: boolean }) {
  const t = useT();
  const ref = useRef<HTMLParagraphElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(!!always);
  useEffect(() => {
    const el = ref.current;
    // Only the browser knows how many lines the words take.
    if (el && !open) setLong(el.scrollHeight > el.clientHeight + 1);
  }, [text, open]);
  return (
    <>
      <p ref={ref} className={'f-quote' + (open ? '' : ' clamp')}>{text}</p>
      {long && !open && <button type="button" className="f-capmore" onClick={() => setOpen(true)}>… {t('feed.more')}</button>}
    </>
  );
}

/** Grey cards while Home reads the phone's data, so posts never jump into place. */
export function FeedSkeleton({ label }: { label: string }) {
  return (
    <div className="f-list f-skel" role="status" aria-label={label}>
      {[0, 1].map((i) => (
        <div key={i} className="f-card" aria-hidden="true">
          <div className="f-head"><span className="sk sk-av" /><span className="sk sk-ln" /></div>
          <div className="sk sk-media" />
          <div className="f-text"><span className="sk sk-ln" /><span className="sk sk-ln short" /></div>
        </div>
      ))}
    </div>
  );
}

/** Two letters for a person or organization without a picture, like Instagram's empty avatar: "Steven Niyibizi" -> "SN". */
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
