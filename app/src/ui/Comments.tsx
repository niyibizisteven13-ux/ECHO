'use client';
import { useEffect, useState } from 'react';
import { useLocal } from '@/lib/bus';
import { addComment, COMMENT_MAX, loadComments } from '@/lib/comments';
import { PLATFORM_NAME } from '@/lib/embed';
import type { StoredProblem } from '@/lib/problems';
import type { OutsideComment } from '@/lib/ytcomments';
import { ago } from './usePost';
import { useAccount } from './hooks';
import { Sheet } from './Sheet';
import { Verified } from './Verified';
import { Icon } from './Icon';
import dynamic from 'next/dynamic';

// Loaded only when a video's comments open, so the feed stays light.
const ViewersSay = dynamic(() => import('./VideoRead').then((m) => m.ViewersSay), { ssr: false });

/** How many comments a post has on Echo (for the count next to the comment button). */
export const useCommentCount = (id: string) => useLocal(() => loadComments(id).length, 0, [id]);

/**
 * Comments open in a sheet over the post, like TikTok: read and write without leaving the feed.
 * A YouTube video also shows its top YouTube comments (read with YouTube's official API, when the owner set a key).
 */
export function CommentsSheet({ p, onClose }: { p: StoredProblem; onClose: () => void }) {
  const list = useLocal(() => loadComments(p.id), [], [p.id]);
  const account = useAccount();
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const embed = p.media?.kind === 'embed' ? p.media.embed : null;
  const yt = embed?.platform === 'youtube' ? embed.id : '';
  const [outside, setOutside] = useState<OutsideComment[] | null>(null);

  useEffect(() => {
    if (!yt) return;
    let on = true;
    fetch('/api/comments?v=' + encodeURIComponent(yt))
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((j: { comments?: OutsideComment[] } | null) => { if (on && j?.comments) setOutside(j.comments); })
      .catch(() => {});
    return () => { on = false; };
  }, [yt]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const r = addComment(p.id, text, { name: account ? (account.org || account.name) : 'Someone', verified: account?.verified });
    if (!r.ok) { setErr(r.message); return; }
    setText(''); setErr('');
  };

  return (
    <Sheet title="Comments" sub={p.title} onClose={onClose}>
      <form className="cm-form" onSubmit={send}>
        <input value={text} maxLength={COMMENT_MAX} aria-label="Add a comment" placeholder="Add a comment…" aria-invalid={!!err} aria-describedby={err ? 'cm-err' : undefined}
          onChange={(e) => { setText(e.target.value); setErr(''); }} />
        <button type="submit" className="cm-send" aria-label="Post comment" disabled={!text.trim()}><Icon name="send" size={20} /></button>
      </form>
      {err && <p id="cm-err" className="c-err" role="alert">{err}</p>}
      {list.length === 0 && !outside?.length && <p className="cm-empty">No comments yet. Start the talk.</p>}
      {list.length > 0 && (
        <ul className="cm-list" aria-label="Comments on Tornship">
          {list.map((c) => (
            <li key={c.id}><span className="cm-by">{c.by}{c.verified && <Verified size={14} />}<small>{ago(c.at)}</small></span><p>{c.text}</p></li>
          ))}
        </ul>
      )}
      {outside && outside.length > 0 && (
        <>
          <h3 className="cm-h">From YouTube</h3>
          {embed && <ViewersSay id={p.id} url={embed.url} />}
          <ul className="cm-list" aria-label="Comments on YouTube">
            {outside.map((c, i) => (
              <li key={i}><span className="cm-by">{c.by}<small>{c.likes > 0 ? `${c.likes} likes` : 'YouTube'}</small></span><p>{c.text}</p></li>
            ))}
          </ul>
        </>
      )}
      {embed && (
        <a className="em-src cm-out" href={embed.url} target="_blank" rel="noopener noreferrer nofollow">
          <Icon name="share" size={16} />{yt && outside?.length ? 'More' : 'Comments'} on {PLATFORM_NAME[embed.platform]}
        </a>
      )}
    </Sheet>
  );
}
