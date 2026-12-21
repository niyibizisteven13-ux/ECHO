import { BIZ_KINDS, businessKind, playbook, type BizKind } from './business';

/**
 * The Echo connector, for Claude and ChatGPT. Used only to build: at the Build step the person
 * taps "Build with Claude" or "Build with ChatGPT", which opens a chat that says
 * "Use Echo to build: <code>". With the Echo connector connected, Claude or ChatGPT calls
 * echo_build with that code and gets the full build brief.
 *
 * The code carries only the public plan (problem title, the fix, name, price, place). No accounts,
 * no phone numbers, no emails, nothing stored on the server. The connector cannot post, pay or send.
 */
export interface BuildBrief {
  title: string;
  fix: string;
  how: string;
  name: string;
  price: number;
  place: string;
  kind: BizKind;
  community: boolean;
}

const PHONE = /\+?\d[\d\s().-]{6,}\d/g;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
const clean = (x: unknown, n: number) => String(x ?? '').replace(EMAIL, '').replace(PHONE, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

export function normBrief(raw: Partial<Record<keyof BuildBrief, unknown>>): BuildBrief | null {
  const title = clean(raw.title, 140);
  if (!title) return null;
  const kind = BIZ_KINDS.includes(raw.kind as BizKind) ? (raw.kind as BizKind) : businessKind({ title, body: clean(raw.how, 240) });
  const community = raw.community === true || kind === 'community';
  return {
    title,
    fix: clean(raw.fix, 80),
    how: clean(raw.how, 240),
    name: clean(raw.name, 30).replace(/\s+/g, ''),
    price: community ? 0 : Math.max(0, Math.min(10_000_000, Math.round(Number(raw.price) || 0))),
    place: clean(raw.place, 60),
    kind,
    community,
  };
}

const b64url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/** Short code with the public plan, e.g. "E1.eyJ0Ijoi…". */
export function encodeBrief(b: BuildBrief): string {
  return 'E1.' + b64url(JSON.stringify({ t: b.title, f: b.fix, h: b.how, n: b.name, p: b.price, a: b.place, k: b.kind, c: b.community ? 1 : 0 }));
}

export function decodeBrief(code: string): BuildBrief | null {
  const m = /E1\.([A-Za-z0-9_-]{8,2400})/.exec(code ?? '');
  if (!m) return null;
  try {
    const j = JSON.parse(unb64url(m[1])) as Record<string, unknown>;
    return normBrief({ title: j.t, fix: j.f, how: j.h, name: j.n, price: j.p, place: j.a, kind: j.k, community: j.c === 1 });
  } catch {
    return null;
  }
}

const money = (n: number) => `${n.toLocaleString('en-US')} RWF`;

/** The full brief Claude or ChatGPT builds from. Plain text. */
export function briefText(b: BuildBrief): string {
  const pb = playbook(b.kind);
  const lines = [
    `Tornship build brief (${pb.label}${b.community ? ', community fix' : ''})`,
    `Problem: ${b.title}${b.place ? ` (${b.place}, Rwanda)` : ' (Rwanda)'}`,
    `The fix: ${b.fix || 'start small by hand'}${b.how ? `. ${b.how}` : ''}`,
    `Name: ${b.name || 'suggest 3 short names and use the first'}`,
    b.community ? 'Price: free (community fix)' : `Price: ${b.price ? money(b.price) : 'not set yet'} per ${pb.unit} (a guess, to check with real customers)`,
    '',
    'Build these, as one simple mobile-first page plus files:',
    ...pb.build.map((x, i) => `${i + 1}. ${x}`),
    `${pb.build.length + 1}. a short WhatsApp message to share the page with ${pb.where}`,
    '',
    'Rules:',
    '- Free to run: a single HTML page (or a free form and a sheet). No paid hosting, no app store.',
    '- Simple English, big buttons, works on a cheap phone with slow data. Add Kinyarwanda if easy.',
    `- Payment: customers pay the owner by their own mobile money or cash. Do not collect card details or build payments.`,
    '- Contact: leave "[your WhatsApp number]" as a placeholder; the owner fills it in. Never invent a phone number or email.',
    `- Count each week: ${pb.count}. Put that count in the sheet.`,
    `- Risk to handle: ${pb.risk}`,
    '- Do not publish or send anything. Give the files to the owner and say how to share them.',
    '',
    'Then ask the owner to send the message to 5 people and tell Oasis in Tornship what happened.',
  ];
  return lines.join('\n');
}

/** Brief from words alone, when the person has no code (e.g. "a lunch delivery in Kicukiro at 1500"). */
export function briefFromText(text: string): BuildBrief | null {
  const t = clean(text, 400);
  if (!t) return null;
  const price = Number((/(\d[\d,]{1,8})\s*(?:rwf|frw|francs?)?/i.exec(t)?.[1] ?? '0').replace(/,/g, ''));
  return normBrief({ title: t, price });
}

/** The words the Build buttons put in Claude or ChatGPT. */
export function buildAsk(code: string): string {
  return `Use the Tornship connector to build this: ${code}`;
}

export function buildLinks(code: string) {
  const q = encodeURIComponent(buildAsk(code));
  return { claude: `https://claude.ai/new?q=${q}`, chatgpt: `https://chatgpt.com/?q=${q}` };
}
