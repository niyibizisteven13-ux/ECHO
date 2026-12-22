/**
 * The invest model: how a backer and a founder agree, in four plain deal types.
 * Pure functions, no storage, so the post page, the offer, Oasis and the agreement all use
 * the same numbers. Tornship never holds or moves money: this only writes down what two people agree.
 */
import type { Stage } from './invest';

/** Gift: nothing back. Loan: paid back in months. Sales: a share of sales until a cap. Share: part of the business. */
export type DealKind = 'gift' | 'loan' | 'sales' | 'share';
export const DEAL_KINDS: DealKind[] = ['gift', 'loan', 'sales', 'share'];

export interface Terms {
  kind: DealKind;
  /** Loan: months to pay back (1-36). */
  months?: number;
  /** Sales: percent of each month's sales (1-30). Share: percent of the business (1-49). */
  pct?: number;
}

export const DEAL_LABEL: Record<DealKind, string> = {
  gift: 'Gift', loan: 'Loan', sales: 'Share of sales', share: 'Share of business',
};

/** One short line for each type: what the backer gets. */
export const DEAL_HINT: Record<DealKind, string> = {
  gift: 'Nothing back. Best for a first small test.',
  loan: 'Paid back in equal months. No interest unless you both agree.',
  sales: 'A part of each month\'s sales until 1.5 times the money is back.',
  share: 'The backer owns part of the business. Needs a registered company and a lawyer.',
};

/** Share of sales stops once the backer has this many times the money back. */
export const SALES_CAP = 1.5;
export const LIMITS = { months: [1, 36], sales: [1, 30], share: [1, 49] } as const;
const DEFAULT: Record<DealKind, Terms> = {
  gift: { kind: 'gift' }, loan: { kind: 'loan', months: 6 }, sales: { kind: 'sales', pct: 10 }, share: { kind: 'share', pct: 10 },
};

const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(n)));

/** Terms that always make sense: missing numbers get the default, numbers outside the limits are pulled in. */
export function cleanTerms(t?: Partial<Terms> | null): Terms {
  const kind: DealKind = t?.kind && DEAL_KINDS.includes(t.kind) ? t.kind : 'loan';
  const d = DEFAULT[kind];
  if (kind === 'loan') return { kind, months: clamp(Number(t?.months) || d.months!, LIMITS.months) };
  if (kind === 'sales') return { kind, pct: clamp(Number(t?.pct) || d.pct!, LIMITS.sales) };
  if (kind === 'share') return { kind, pct: clamp(Number(t?.pct) || d.pct!, LIMITS.share) };
  return { kind };
}

/** Oasis's pick for the stage: an untested idea should not owe money; a selling business can share sales. */
export function suggestDeal(stage: Stage): { terms: Terms; why: string } {
  if (stage === 'Selling') return { terms: DEFAULT.sales, why: 'People already pay, so a share of sales pays the backer back as it grows.' };
  if (stage === 'Tested') return { terms: DEFAULT.loan, why: 'People said yes but nobody paid yet: a small loan keeps it simple.' };
  return { terms: DEFAULT.gift, why: 'Nobody has paid yet, so owing money is a risk for the founder. Start with a small gift or skills.' };
}

const rwf = (n: number) => 'RWF ' + Math.round(n).toLocaleString('en-US');

/** "Loan, 6 months" */
export function termsShort(t: Terms): string {
  const c = cleanTerms(t);
  if (c.kind === 'loan') return `Loan, ${c.months} ${c.months === 1 ? 'month' : 'months'}`;
  if (c.kind === 'sales') return `${c.pct}% of sales`;
  if (c.kind === 'share') return `${c.pct}% of the business`;
  return 'Gift';
}

/** What these terms mean for this amount, in numbers anyone can check. */
export function dealLines(amount: number, t: Terms): string[] {
  const c = cleanTerms(t);
  const a = Math.max(0, Math.round(amount));
  if (c.kind === 'gift') return [a ? `The backer gives ${rwf(a)} and gets nothing back.` : 'The backer gives and gets nothing back.', 'Updates and thanks are still owed.'];
  if (c.kind === 'loan') {
    const lines = [`The founder pays back ${a ? rwf(a) : 'the money'} in ${c.months} ${c.months === 1 ? 'month' : 'months'}.`];
    if (a) lines.push(`About ${rwf(Math.ceil(a / c.months!))} a month, starting the month after the last part is paid.`);
    lines.push('No interest unless both agree in writing.');
    return lines;
  }
  if (c.kind === 'sales') {
    const back = a * SALES_CAP;
    return [
      `The backer gets ${c.pct}% of each month's sales${a ? ` until ${rwf(back)} is back` : ` until ${SALES_CAP} times the money is back`}.`,
      `Every RWF 100,000 of sales pays the backer ${rwf(100000 * c.pct! / 100)}.`,
      'If sales stop, nothing more is owed.',
    ];
  }
  const lines = [`The backer owns ${c.pct}% of the business.`];
  if (a) lines.push(`That says the whole business is worth ${rwf(a * 100 / c.pct!)} today.`);
  lines.push('Only for a company registered with RDB, with the agreement checked by a lawyer.');
  return lines;
}

/** The backer's own record of how a deal moves. Tornship moves no money: these are notes, not payments. */
export type Step = 'sent' | 'yes' | 'met' | 'signed' | 'paid1' | 'paid2' | 'paid3' | 'back' | 'no';

/** Gifts end when the last part is paid; others end when the backer is paid back. */
export function steps(kind: DealKind): Step[] {
  const s: Step[] = ['sent', 'yes', 'met', 'signed', 'paid1', 'paid2', 'paid3'];
  return kind === 'gift' ? s : [...s, 'back'];
}

export const STEP_LABEL: Record<Step, string> = {
  sent: 'Offer sent', yes: 'Founder said yes', met: 'Met in person', signed: 'Agreement signed',
  paid1: 'First part paid', paid2: 'Second part paid', paid3: 'Last part paid', back: 'Paid back', no: 'Founder said no',
};

/** The next step after this one, or null when the deal is over. */
export function nextStep(kind: DealKind, at: Step): Step | null {
  if (at === 'no') return null;
  const s = steps(kind);
  const i = s.indexOf(at);
  return i < 0 || i === s.length - 1 ? null : s[i + 1];
}

/** "22 December 2026" in Kigali time. */
export const kigaliDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Kigali' });

/** "22 Dec" in Kigali time, for the backer's record. */
export const kigaliDay = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Kigali' });

/**
 * A plain agreement both people fill in, sign and keep. Built only from the post and the offer.
 * Blanks for names and ID numbers: Tornship never stores them.
 */
export function agreementText(a: { title: string; amount: number; uses: string[]; terms: Terms; date: number; units?: string }): string {
  const c = cleanTerms(a.terms);
  const amt = a.amount > 0 ? rwf(a.amount) : 'RWF ________';
  const title = a.title.replace(/^Pitch:\s*/i, '').trim();
  const uses = a.uses.length ? a.uses.map((u) => `   - ${u}`).join('\n') : '   - ________';
  const unit = a.units || 'sales';
  const back: Record<DealKind, string> = {
    gift: 'This is a gift. The founder owes no money back.',
    loan: `This is a loan with no interest unless written here: ____. The founder pays back ${amt} in ${c.months} equal monthly payments, starting the month after the last part is paid.`,
    sales: `The founder pays the backer ${c.pct}% of each month's sales, by the 5th of the next month, until ${a.amount > 0 ? rwf(a.amount * SALES_CAP) : `${SALES_CAP} times the money`} has been paid. If sales stop, nothing more is owed.`,
    share: `The backer owns ${c.pct}% of the company, written in the company's records at RDB. Rights to profits and decisions are set out in an attached shareholder agreement checked by a lawyer.`,
  };
  const stop: Record<DealKind, string> = {
    gift: 'If the work stops, the founder tells the backer within 7 days and returns any money not yet spent.',
    loan: 'If the work stops, the founder tells the backer within 7 days, returns money not yet spent, and the two agree in writing how the rest is paid back.',
    sales: 'If the work stops, the founder tells the backer within 7 days and returns money not yet spent. Nothing more is owed.',
    share: 'If the company closes, the backer is treated like any owner of its shares.',
  };
  return [
    `AGREEMENT TO BACK: ${title}`,
    `Date: ${kigaliDate(a.date)}`,
    '',
    'Backer: full name ______________________',
    '        ID number ______________________',
    'Founder: full name _____________________',
    '        ID number ______________________',
    '',
    `1. The backer gives ${amt} for:`,
    uses,
    `2. The money is paid in three parts: 40% now, 30% after the first 10 ${unit} are sold and paid, 30% after one month of numbers. Each part is paid by mobile money or bank to an account in the founder's own name.`,
    `3. ${back[c.kind]}`,
    '4. Every month the founder shares sales, costs, what the money bought and the receipts.',
    `5. ${stop[c.kind]}`,
    '6. Tornship is not part of this agreement. It holds no money, gives no guarantee and checks no promise.',
    '',
    'Signed, backer: ______________    Signed, founder: ______________',
    'Witness: full name ______________  Signature ______________',
  ].join('\n');
}
