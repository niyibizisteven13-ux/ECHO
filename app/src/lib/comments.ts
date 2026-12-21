/**
 * Comments on a post, read in a sheet over the post (like TikTok), so nobody has to leave the feed.
 * Kept on this phone until accounts and the database exist. Same rules as every post: no phone numbers or emails.
 */
import { emit } from './bus';
import { hasPhone } from './privacy';
import { autoCheck } from './safety';

export interface Comment { id: string; by: string; text: string; at: number; verified?: boolean; /** Written on this phone. */ mine?: boolean }
export const COMMENT_MAX = 300;
const KEY = (post: string) => `echo:comments:${post}`;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;

export function loadComments(post: string): Comment[] {
  try {
    const x = JSON.parse(localStorage.getItem(KEY(post)) || '[]');
    return Array.isArray(x) ? x.filter((c) => c && typeof c.text === 'string') : [];
  } catch { return []; }
}

export type CommentCheck = { ok: true; text: string } | { ok: false; message: string };
export function checkComment(raw: string): CommentCheck {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text) return { ok: false, message: 'Write something first.' };
  if (text.length > COMMENT_MAX) return { ok: false, message: `Keep it under ${COMMENT_MAX} letters.` };
  if (hasPhone(text) || EMAIL.test(text)) return { ok: false, message: 'Remove phone numbers and emails. Tornship never shows them.' };
  const a = autoCheck(text);
  if (!a.ok) return a;
  return { ok: true, text };
}

export function addComment(post: string, raw: string, by: { name: string; verified?: boolean }, now = Date.now()): CommentCheck {
  const c = checkComment(raw);
  if (!c.ok) return c;
  const list = [{ id: 'c' + now.toString(36), by: by.name.slice(0, 40) || 'Someone', text: c.text, at: now, verified: by.verified, mine: true }, ...loadComments(post)].slice(0, 500);
  try { localStorage.setItem(KEY(post), JSON.stringify(list)); } catch { return { ok: false, message: 'This phone is full.' }; }
  emit();
  return c;
}
