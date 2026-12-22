/**
 * Mentions on a post: @names of people or organizations the poster wants to see it, like Instagram tags.
 * A name is letters, digits, _ and . only, so an email or a phone number can never pass as one.
 * Until accounts are in the database the names are shown on the post; nobody is messaged.
 */
export const MENTION_MAX = 5;
const NAME = /^[a-z0-9_.]{2,30}$/i;
/** Six digits in a row is a phone number in disguise, not a name. */
const DIGITS = /\d{6,}/;

/** One name, cleaned: "@Kigali_Youth," → "Kigali_Youth". Null when it is not a name. */
export function cleanMention(raw: string): string | null {
  const n = raw.trim().replace(/^@+/, '').replace(/[.,;:!?]+$/, '');
  if (!NAME.test(n) || DIGITS.test(n) || /^[._]|[._]$/.test(n)) return null;
  return n;
}

/** Names from the "Tag people" box and @names in the caption, without repeats, at most 5. */
export function parseMentions(box: string, caption = ''): string[] {
  const fromBox = box.split(/[\s,]+/).filter(Boolean);
  // In the caption only words that start with @ count, and never the middle of an email (a@b.rw).
  const fromCaption = Array.from(caption.matchAll(/(?:^|[^\w@.])@([a-z0-9_.]+)/gi), (m) => m[1]);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...fromBox, ...fromCaption]) {
    const n = cleanMention(raw);
    if (!n || seen.has(n.toLowerCase())) continue;
    seen.add(n.toLowerCase());
    out.push(n);
    if (out.length === MENTION_MAX) break;
  }
  return out;
}

/** Words in the box that are not names, to explain why they were left out. */
export const badMentions = (box: string) => box.split(/[\s,]+/).filter(Boolean).filter((w) => !cleanMention(w));
