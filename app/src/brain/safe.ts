/** Shared cleaning rules for anything that goes into or comes out of Oasis. */

/** Phone-number-like runs of digits (7+ digits, with spaces, dashes or a leading +). */
export const PHONE = /\+?\d[\d\s-]{6,}\d/g;

export const hasPhone = (t: string) => new RegExp(PHONE.source).test(t);
export const stripPhones = (t: string) => t.replace(PHONE, '').replace(/\s{2,}/g, ' ').trim();

/** Plain text only: drop tags and control characters, strip phones, cap length. */
export function plain(x: unknown, n: number): string {
  return stripPhones(String(x ?? '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')).slice(0, n);
}

/** Only https links survive. Anything else becomes null. */
export function safeUrl(u: unknown): string | null {
  try {
    const x = new URL(String(u ?? ''));
    return x.protocol === 'https:' ? x.toString() : null;
  } catch {
    return null;
  }
}

/** Every AI answer carries this line. */
export const AI_NOTE = 'Oasis is AI and can be wrong. Check with real people and the sources before you act.';
