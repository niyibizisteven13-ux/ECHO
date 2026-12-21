import { FEE_RATE } from '@/help/money';

/**
 * Echo's terms and privacy notice, in plain words. Each says what the app really does today.
 * Change the version date whenever the words change. A lawyer in Rwanda should read both before launch.
 */
export const LEGAL_VERSION = '21 December 2026';

export interface Part { h: string; p: string[] }

const contact = () => {
  const e = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return e && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) ? `Write to ${e}.` : 'Write to us from Settings, Help.';
};

export const PRIVACY: Part[] = [
  { h: 'Who we are', p: ['Tornship is a problem-solving app made in Rwanda. Tornship decides how your data is used and is responsible for it.', contact()] },
  { h: 'What we keep', p: [
    'Your name, area, topics, bio and the roles you add.',
    'Your WhatsApp number or email, so Tornship’s bot can reach you. It is encrypted, found only by a scrambled code, and never shown to anyone.',
    'What you post, comment, rate, say “me too” to, and your Solve progress.',
    'Photos you post or use on your profile. Tornship redraws them on your phone first, which removes the place they were taken.',
  ] },
  { h: 'Where it is kept', p: ['Until your account is online, most of it stays on this phone. Once you sign in, it is kept in Tornship’s database (Supabase), protected by rules that let only you, and reviewers for reports, see private parts.'] },
  { h: 'Oasis, our AI', p: [
    'To make plans and answers, Oasis sends the words of the post or question to Claude, made by Anthropic. Phone numbers and emails are removed first.',
    'Web searches use only a post’s public title, topic and place. Oasis can be wrong, and every answer says so and shows its sources.',
  ] },
  { h: 'Messages from Tornship', p: ['Tornship’s bot messages only people who gave their own number or email and agreed. Never your contacts. No messages from 20:00 to 07:00 Kigali time, at most one reminder a day. Reply STOP to end, or use the link in any email.'] },
  { h: 'Who helps us', p: ['Supabase (database and sign-in), Anthropic (Oasis), Meta’s WhatsApp Business Platform, Resend (email), and YouTube for videos you link. Some keep data outside Rwanda. We never sell your data and there are no ads.'] },
  { h: 'Your rights', p: [
    'Under Rwanda’s law on the protection of personal data and privacy (Law No 058/2021), you can see, correct, download or delete your data, and object to how it is used.',
    'Settings has Download my data and Delete my data. For anything else, contact us.',
  ] },
  { h: 'How long', p: ['We keep your data while your account is open and delete it when you ask, unless a law says we must keep a record (for example, of payments).'] },
  { h: 'Under 16', p: ['If you are under 16, ask a parent or guardian before you use Tornship.'] },
];

export const TERMS: Part[] = [
  { h: 'Using Tornship', p: ['Tornship helps people share problems, prove them and fix them together. Use your real name and your own number or email. One account per person.'] },
  { h: 'Your posts', p: ['What you post stays yours. You let Tornship show it, keep a dated record of it and use its public parts to make plans. Follow the community rules; reports can hide a post.'] },
  { h: 'Oasis is not advice', p: ['Oasis is AI and can be wrong. Its plans, prices and letters are a start, not financial, legal or medical advice. Check with real people and offices.'] },
  { h: 'Investing', p: ['Tornship passes offers between backers and founders through its bot. Tornship does not hold or move money, check returns or promise anything. Agree terms in writing and meet first.'] },
  { h: 'Paid help', p: [`Paid help is paid through a licensed payment company. Tornship keeps ${Math.round(FEE_RATE * 100)}% and the helper is paid when the person who asked confirms the work. Until a payment company is connected, paid help is practice and no money moves.`] },
  { h: 'Pro', p: ['Pro is earned by work on Tornship and checked by Tornship’s server. It cannot be bought or asked for. Reviewers can remove it when the rules are broken.'] },
  { h: 'Other platforms', p: ['Videos from YouTube, TikTok and others play in their own players and follow their own terms.'] },
  { h: 'Limits', p: ['Tornship is offered as it is. We work to keep it safe and running, but we are not responsible for what people agree between themselves.'] },
  { h: 'Changes and law', p: ['When these terms change, the date above changes and the app tells you. Rwandan law applies.', contact()] },
];
