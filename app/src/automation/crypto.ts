import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** Stable id for a phone number: a salted hash. Used to look a person up without storing the number in the clear. */
export const hashPhone = (phone: string, salt: string) => createHmac('sha256', salt).update(phone.replace(/\D/g, '')).digest('hex').slice(0, 32);

/** Stable id for an email address, the same way. */
export const hashEmail = (email: string, salt: string) => createHmac('sha256', salt).update('email:' + email.trim().toLowerCase()).digest('hex').slice(0, 32);

const key = (hex: string) => {
  const k = Buffer.from(hex, 'hex');
  if (k.length !== 32) throw new Error('ECHO_DATA_KEY must be 64 hex characters');
  return k;
};

/** WhatsApp needs the number to reply later, so it is kept encrypted (AES-256-GCM), never in the clear. */
export function encrypt(plain: string, hexKey: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(hexKey), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return 'enc:' + Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}

export function decrypt(blob: string, hexKey: string): string {
  if (!blob.startsWith('enc:')) return blob;
  const b = Buffer.from(blob.slice(4), 'base64');
  const d = createDecipheriv('aes-256-gcm', key(hexKey), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}

/** Check Meta's X-Hub-Signature-256 header against the raw request body. */
export function validSignature(raw: string, header: string | null, secret: string): boolean {
  if (!header || !header.startsWith('sha256=')) return false;
  const want = Buffer.from(createHmac('sha256', secret).update(raw).digest('hex'));
  const got = Buffer.from(header.slice(7));
  return want.length === got.length && timingSafeEqual(want, got);
}

/** A short signature so an unsubscribe link works only for the contact it was made for. */
export const unsubToken = (contactId: string, salt: string) => createHmac('sha256', salt).update('unsub:' + contactId).digest('hex').slice(0, 24);
export function validUnsub(contactId: string, token: string, salt: string): boolean {
  const a = Buffer.from(unsubToken(contactId, salt)), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
