'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { clearDraft, emptyDraft, hasContent, loadDraft, saveDraft, type Draft, type Step } from '@/lib/draft';
import { ContactStep } from '@/ui/ContactStep';
import { Sheet } from '@/ui/Sheet';
import { Icon } from '@/ui/Icon';
import { SelectStep } from '@/compose/SelectStep';
import { EditStep } from '@/compose/EditStep';
import dynamic from 'next/dynamic';
import { readLink } from '@/compose/LinkArticle';
import { ARTICLE_MIN } from '@/lib/article';

// The Share step (caption, goal, tags, documents, pitch) loads when it is reached, so Post opens fast.
const ShareStep = dynamic(() => import('@/compose/ShareStep').then((m) => m.ShareStep), { ssr: false });

const STEPS: Step[] = ['select', 'edit', 'share'];

/**
 * Posting a problem, like an Instagram post:
 * 1. Select: full-screen gallery (pick or take a photo, or type on a text card).
 * 2. Edit: crop, filters, light (photos only).
 * 3. Share: caption, location, topic (Oasis picks it, the person can change it), then Share.
 * Every step has Back (and the phone's back button works). The post is saved as a draft after every change.
 */
export default function NewPostPage() {
  return <Suspense fallback={null}><NewPost /></Suspense>;
}

function NewPost() {
  const r = useRouter();
  const q = useSearchParams();
  const [d, setD] = useState<Draft>(() => emptyDraft());
  // A saved draft waits for "Continue" or "Start new" before anything is saved over it.
  const [saved, setSaved] = useState<Draft | null>(null);
  const [live, setLive] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [posted, setPosted] = useState('');
  const pushed = useRef(0);

  const set = useCallback((p: Partial<Draft>) => setD((x) => ({ ...x, ...p, at: Date.now() })), []);

  const wanted = (q.get('step') as Step) || 'select';
  // Edit (filter, crop) is for one photo; a collection keeps every photo as it is.
  const canEdit = d.mode === 'photo' && !!d.photo && (d.photos?.length ?? 0) <= 1;
  const link = d.mode === 'link' ? readLink(d.url ?? '') : null;
  const canShare = d.mode === 'photo' ? !!d.photo || (d.photos?.length ?? 0) > 0
    : d.mode === 'link' ? !!(link?.embed || link?.doc)
    : d.mode === 'article' ? d.text.trim().length >= 8 && (d.body ?? '').trim().length >= ARTICLE_MIN
    : d.text.trim().length >= 8;
  const step: Step = !STEPS.includes(wanted) ? 'select'
    : wanted === 'edit' && !canEdit ? 'select'
    : wanted === 'share' && !canShare ? 'select'
    : wanted;

  useEffect(() => {
    const old = loadDraft();
    /* eslint-disable react-hooks/set-state-in-effect -- read the saved draft once from the browser after load */
    // Opened in the middle of the flow (a refresh): carry straight on.
    if (old && wanted !== 'select') { setD(old); setLive(true); return; }
    if (old) setSaved(old); else setLive(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const pop = () => { pushed.current = Math.max(0, pushed.current - 1); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  useEffect(() => { if (live) saveDraft({ ...d, step }); }, [d, step, live]);

  const go = (next: Step) => { pushed.current += 1; window.history.pushState(null, '', `?step=${next}`); };
  const back = () => {
    if (pushed.current > 0) { pushed.current -= 1; window.history.back(); return; }
    const prev: Step = step === 'share' && canEdit ? 'edit' : 'select';
    window.history.replaceState(null, '', prev === 'select' ? '/new' : `?step=${prev}`);
  };

  const resume = () => {
    if (!saved) return;
    setD(saved); setSaved(null); setLive(true);
    const photo = saved.mode === 'photo' && !!saved.photo && (saved.photos?.length ?? 0) <= 1;
    if (saved.step === 'edit' && photo) go('edit');
    if (saved.step === 'share') { if (photo) go('edit'); go('share'); }
  };
  const startNew = () => { clearDraft(); setSaved(null); setLive(true); };

  const close = () => { if (hasContent(d)) setLeaving(true); else r.push('/'); };
  const discard = () => { setLive(false); clearDraft(); r.push('/'); };
  const keep = () => { saveDraft({ ...d, step }); setLive(false); r.push('/'); };

  const done = (id: string, askContact: boolean) => {
    setLive(false); clearDraft();
    if (askContact) setPosted(id); else r.push('/post/' + id);
  };

  if (posted) return <ContactStep onDone={() => r.push('/post/' + posted)} />;

  return (
    <>
      {step === 'select' && <SelectStep d={d} set={set} onClose={close} onNext={() => go(canEdit ? 'edit' : 'share')} canNext={canShare} />}
      {step === 'edit' && <EditStep d={d} set={set} onBack={back} onNext={() => go('share')} />}
      {step === 'share' && <ShareStep d={d} set={set} onBack={back} onDone={done} />}

      {saved && (
        <Sheet title="Continue your draft?" sub="You started a post." onClose={resume}>
          <div className="pe-draft">
            {saved.mode === 'photo' && saved.photo
              // eslint-disable-next-line @next/next/no-img-element -- local data URL
              ? <img src={saved.photo} alt="" />
              : <span>{saved.text || saved.url}</span>}
          </div>
          <button type="button" className="e-btn pri wide" onClick={resume}><Icon name="edit" size={18} />Continue</button>
          <button type="button" className="e-btn ghost wide pe-gap" onClick={startNew}>Start new</button>
        </Sheet>
      )}
      {leaving && (
        <Sheet title="Save draft?" sub="Finish it later. It stays on this phone." onClose={() => setLeaving(false)}>
          <button type="button" className="e-btn pri wide" onClick={keep}><Icon name="bookmark" size={18} />Save draft</button>
          <button type="button" className="e-btn ghost wide pe-gap pe-danger" onClick={discard}><Icon name="trash" size={18} />Discard</button>
        </Sheet>
      )}
    </>
  );
}
