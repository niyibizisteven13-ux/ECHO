import { NextResponse } from 'next/server';
import { validUnsub } from '@/automation/crypto';
import { getStore } from '@/automation/runtime';

/** One click ends Echo's emails for this person (the link is signed for their contact only). Also works as one-click POST. */
async function stop(req: Request) {
  const u = new URL(req.url);
  const c = u.searchParams.get('c') ?? '', t = u.searchParams.get('t') ?? '', salt = process.env.PHONE_SALT;
  if (!salt || !/^[a-f0-9]{32}$/.test(c) || !validUnsub(c, t, salt)) return new NextResponse('This link is not valid.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const store = getStore();
  const contact = await store.contact(c);
  if (contact) {
    if (contact.channels.email) contact.channels.email = { ...contact.channels.email, optedIn: false };
    if (!contact.channels.whatsapp?.optedIn) contact.optedOut = true;
    await store.saveContact(contact);
  }
  return new NextResponse('You are unsubscribed. Tornship will not email you again. You can close this page.', { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
export const GET = stop;
export const POST = stop;
