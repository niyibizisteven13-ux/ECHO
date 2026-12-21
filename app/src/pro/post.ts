import { emptyEvidence } from '@/evidence/types';
import { parseLink, PLATFORM_NAME, RATIOS, type Embed } from '@/lib/embed';
import { hasPhone } from '@/lib/privacy';
import { autoCheck } from '@/lib/safety';
import type { Category, StoredProblem } from '@/lib/problems';
import { guessCategory } from '@/lib/report';

/** What a contributor fills in on the dashboard's Post screen. */
export interface LinkDraft { link: string; title: string; text: string; area: string; topic: Category | ''; ratio?: number }
export const EMPTY_DRAFT: LinkDraft = { link: '', title: '', text: '', area: '', topic: '' };

export const TITLE_MIN = 8;
export const TITLE_MAX = 120;
export const TEXT_MAX = 400;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;

export type LinkCheck = { ok: true; embed: Embed } | { ok: false; message: string };

/** Read the link and say plainly what is wrong, if anything. */
export function checkLink(raw: string): LinkCheck {
  const t = raw.trim();
  if (!t) return { ok: false, message: 'Paste a link.' };
  if (!/^https:\/\//i.test(t)) return { ok: false, message: 'Link must start with https://' };
  const e = parseLink(t);
  if (!e) return { ok: false, message: `Use a public ${Object.values(PLATFORM_NAME).join(', ')} link to one video or post.` };
  return { ok: true, embed: e };
}

export interface Poster { name: string; verified: boolean }
export type LinkPostResult = { ok: true; post: StoredProblem } | { ok: false; message: string; field: keyof LinkDraft };

/** Turn the dashboard form into a feed post. Same rules as every post: no phone numbers or emails. */
export function makeLinkPost(d: LinkDraft, by: Poster, now = Date.now()): LinkPostResult {
  const link = checkLink(d.link);
  if (!link.ok) return { ok: false, message: link.message, field: 'link' };
  const title = d.title.trim().replace(/\s+/g, ' ');
  const text = d.text.trim();
  const area = d.area.trim();
  if (title.length < TITLE_MIN) return { ok: false, message: 'Add a title of a few words.', field: 'title' };
  if (title.length > TITLE_MAX) return { ok: false, message: `Keep the title under ${TITLE_MAX} letters.`, field: 'title' };
  if (text.length > TEXT_MAX) return { ok: false, message: `Keep the words under ${TEXT_MAX} letters.`, field: 'text' };
  for (const [field, v] of [['title', title], ['text', text], ['area', area]] as const) {
    if (hasPhone(v) || EMAIL.test(v)) return { ok: false, message: 'Remove phone numbers and emails. Tornship never shows them.', field };
  }
  const auto = autoCheck(`${title} ${text}`);
  if (!auto.ok) return { ok: false, message: auto.message, field: 'text' };
  return {
    ok: true,
    post: {
      id: 'l' + now.toString(36), at: now, title, body: text || undefined,
      area: area.slice(0, 40) || undefined, category: d.topic || guessCategory(`${title} ${text}`),
      anon: false, origin: 'social',
      source: { name: by.name, url: link.embed.url, verified: by.verified, contributor: true },
      media: { kind: 'embed', embed: RATIOS.some(([x]) => x === d.ratio) ? { ...link.embed, ratio: d.ratio } : link.embed },
      evidence: emptyEvidence(),
    },
  };
}

/** The draft is kept on this phone so nothing is lost when the contributor leaves the page. */
const KEY = 'echo:pro:draft';
export function loadDraft(): LinkDraft {
  try { return { ...EMPTY_DRAFT, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return EMPTY_DRAFT; }
}
export function saveDraft(d: LinkDraft) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } }
export function clearDraft() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
