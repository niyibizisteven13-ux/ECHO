'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { loadMine, saveMine } from '@/lib/problems';
import { CAT_EMOJI, guessCategory, makeReport } from '@/lib/report';
import { Icon } from '@/ui/Icon';

/** Post a problem in one step. Oasis picks the topic and checks it; the person only says what happens. */
export default function NewPost() {
  const r = useRouter();
  const [text, setText] = useState('');
  const [area, setArea] = useState('');
  const [saw, setSaw] = useState(false);
  const [err, setErr] = useState('');
  const emoji = text.trim().length > 3 ? CAT_EMOJI[guessCategory(text)] : '📣';
  const post = (e: React.FormEvent) => {
    e.preventDefault();
    const res = makeReport({ text, area, saw });
    if (!res.ok) { setErr(res.message); return; }
    saveMine([res.post, ...loadMine()]);
    r.push('/post/' + res.post.id);
  };
  return (
    <form className="n-wrap" onSubmit={post}>
      <div className="n-emoji" aria-hidden="true">{emoji}</div>
      <h1 className="n-title">What is the problem?</h1>
      <textarea className="n-text" value={text} autoFocus maxLength={400} rows={4} aria-label="What is the problem?"
        placeholder="Tomatoes spoil before sunset at our market." onChange={(e) => { setText(e.target.value); setErr(''); }} />
      <div className="n-row">
        <label className="n-chip"><Icon name="pin" size={18} /><input value={area} maxLength={40} aria-label="Where" placeholder="Where?" onChange={(e) => setArea(e.target.value)} /></label>
        <button type="button" className={'n-chip' + (saw ? ' on' : '')} aria-pressed={saw} onClick={() => setSaw(!saw)}>👀 I saw it</button>
      </div>
      {err && <p className="n-err" role="alert">{err}</p>}
      <button className="n-post" type="submit" disabled={text.trim().length < 8}><Icon name="send" size={20} />Post</button>
      <p className="n-note"><Icon name="shield" size={16} />Name hidden. No phone numbers.</p>
    </form>
  );
}
