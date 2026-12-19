/**
 * How the bot reaches a person: a WhatsApp number or an email, given by them, with consent.
 * On the phone it is kept only for its owner. On the server the number is encrypted, looked up by a salted hash,
 * and never shown to anyone else: the bot passes messages, so helpers and solvers never see it.
 */
export type ContactKind = 'whatsapp' | 'email';
export interface MyContact { kind: ContactKind; value: string; optedInAt: number }

/** Rwanda mobile numbers: 07X XXX XXXX, 2507…, +250 7… (MTN 78/79, Airtel 72/73). */
export function parseContact(raw: string): { ok: true; kind: ContactKind; value: string } | { ok: false; message: string } {
  const v = raw.trim();
  if (!v) return { ok: false, message: 'Add a WhatsApp number or email.' };
  if (v.includes('@')) {
    const e = v.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) && e.length <= 254 ? { ok: true, kind: 'email', value: e } : { ok: false, message: 'Check the email.' };
  }
  const d = v.replace(/[\s().-]/g, '');
  const m = d.match(/^(?:\+?250|0)?(7[2389]\d{7})$/);
  return m ? { ok: true, kind: 'whatsapp', value: '+250' + m[1] } : { ok: false, message: 'Use a Rwanda number, like 078 123 4567.' };
}

/** Shown back to the owner only: +250 78• ••• •67, a•••@mail.com */
export function maskContact(c: Pick<MyContact, 'kind' | 'value'>): string {
  if (c.kind === 'email') { const [u, d] = c.value.split('@'); return `${u.slice(0, 1)}•••@${d}`; }
  return `${c.value.slice(0, 6)}• ••• •${c.value.slice(-2)}`;
}

const KEY = 'echo:contact';
export function loadContact(): MyContact | null {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') as MyContact | null; } catch { return null; }
}
export function saveContact(c: MyContact | null) {
  try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ }
}
