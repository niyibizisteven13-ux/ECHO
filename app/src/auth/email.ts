import { hasPhone } from '@/lib/privacy';

/** A plain check that this looks like an email. The server checks again. */
export function checkEmail(raw: string): { ok: true; email: string } | { ok: false; message: string } {
  const email = raw.trim().toLowerCase();
  if (!email) return { ok: false, message: 'Type your email.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return { ok: false, message: 'Check the email.' };
  if (hasPhone(email.split('@')[0])) return { ok: false, message: 'Use an email without a phone number.' };
  return { ok: true, email };
}

/** Show an email without giving it away: n•••@gmail.com */
export const maskEmail = (email: string) => {
  const [u, d] = email.split('@');
  return d ? `${u.slice(0, 1)}•••@${d}` : '•••';
};

/** Codes are 6 digits; people paste them with spaces. */
export const cleanCode = (raw: string) => raw.replace(/\D/g, '').slice(0, 6);
