import { emit } from './bus';
import { hasPhone } from './privacy';
import type { StoredProblem } from './problems';
import type { Evidence } from '@/evidence/types';
import { districtSite, placeOf, type Place } from './places';

/**
 * Where to send a report about a public problem in Rwanda, and the letter to send.
 * Echo never sends it: the person copies, shares or emails it themselves.
 * Office names and websites were checked on the date below; they change, so the screen says to confirm.
 */
export const OFFICES_CHECKED = '20 Dec 2026';

export type OfficeId = 'sector' | 'district' | 'wasac' | 'reg' | 'rura' | 'rtda' | 'mineduc' | 'moh' | 'minaloc' | 'ombudsman';

export interface Office {
  id: OfficeId;
  name: string;
  /** What it is in charge of, in a few words. */
  handles: string;
  /** Official https site, to find the current way to reach it. */
  url?: string;
  /** How to hand the letter in. */
  how: string;
  /** Who the letter is addressed to, when Echo knows the place. */
  to?: string;
}

export const OFFICES: Record<OfficeId, Office> = {
  sector: { id: 'sector', name: 'Sector office (Umurenge)', handles: 'First stop for any local problem', how: 'Hand it to the Executive Secretary, or raise it at the next Inteko y\'Abaturage (citizens\' assembly).' },
  district: { id: 'district', name: 'District office', handles: 'Local roads, markets, schools and health centres', how: 'Hand it to the district\'s Executive Secretary, or send it through the district website.' },
  wasac: { id: 'wasac', name: 'WASAC Group', handles: 'Water supply and sanitation', url: 'https://www.wasac.rw', how: 'Use the contact page on its website, or its branch office in your district.' },
  reg: { id: 'reg', name: 'Rwanda Energy Group (REG)', handles: 'Electricity supply and power cuts', url: 'https://www.reg.rw', how: 'Use the contact page on its website, or its branch office in your district.' },
  rura: { id: 'rura', name: 'RURA', handles: 'Fares, fuel prices, water, power and telecom service quality', url: 'https://www.rura.rw/about/consumer-affairs/complaints-handling-procedures', how: 'Follow its complaints procedure. It asks that you first complain to the company itself.' },
  rtda: { id: 'rtda', name: 'Rwanda Transport Development Agency (RTDA)', handles: 'National roads and bridges', url: 'https://www.rtda.gov.rw', how: 'Use the contact page on its website. Local roads go to your district.' },
  mineduc: { id: 'mineduc', name: 'District education office', handles: 'Public schools and teachers', url: 'https://www.mineduc.gov.rw', how: 'Hand it to the District Director of Education, copy the school head.' },
  moh: { id: 'moh', name: 'District health office', handles: 'Health centres and hospitals', url: 'https://www.moh.gov.rw', how: 'Hand it to the district hospital director or the health centre head.' },
  minaloc: { id: 'minaloc', name: 'MINALOC (via Irembo)', handles: 'When the local office did not answer', url: 'https://support.new.irembo.gov.rw/en/support/solutions/articles/47001285103-how-a-citizen-can-register-a-complaint-with-minaloc-through-mbaza-service-', how: 'Register a complaint through Irembo. Mention the date you reported locally.' },
  ombudsman: { id: 'ombudsman', name: 'Office of the Ombudsman', handles: 'Injustice or corruption in a public service', url: 'https://www.ombudsman.gov.rw', how: 'Use its petitions page. Only facts you can show.' },
};

/** The local offices for a place: the sector (Umurenge) and the district, named when Echo knows them. */
function local(id: 'sector' | 'district', pl: Place): Office {
  const o = OFFICES[id];
  if (id === 'sector' && pl.sector) return { ...o, name: `${pl.sector} Sector office`, to: `The Executive Secretary, ${pl.sector} Sector, ${pl.district} District` };
  if (id === 'district' && pl.district) return { ...o, name: `${pl.district} District office`, url: districtSite(pl.district), to: `The Executive Secretary, ${pl.district} District` };
  return o;
}

/**
 * Offices for a problem, the one in charge first, then where to go next if nobody answers:
 * sector, district, MINALOC through Irembo. Local roads go to the district before RTDA.
 */
export function officesFor(p: Pick<StoredProblem, 'title' | 'body' | 'category' | 'area'>): Office[] {
  const t = `${p.title} ${p.body ?? ''}`.toLowerCase();
  const pl = placeOf(p.area);
  const ids: OfficeId[] = [];
  if (p.category === 'water' || /water|tap|pipe|borehole|toilet|sanitation/.test(t)) ids.push('wasac');
  if (p.category === 'energy' || /electric|power|blackout|grid|street ?light/.test(t)) ids.push('reg');
  if (/fare|fuel|ticket|bus price/.test(t)) ids.push('rura');
  if (/road|bridge|pothole|drain|flood/.test(t)) ids.push('district', 'rtda');
  if (/school|teacher|class/.test(t)) ids.push('mineduc');
  if (/clinic|health cent|hospital|nurse|medicine/.test(t)) ids.push('moh');
  if (/market|garbage|waste|security/.test(t)) ids.push('district');
  if (/corrupt|bribe|injustice|unfair/.test(t)) ids.push('ombudsman');
  return [...new Set<OfficeId>([...ids, 'sector', 'district', 'minaloc'])].map((id) => (id === 'sector' || id === 'district' ? local(id, pl) : OFFICES[id]));
}

/** Where to go if this office does not answer in two weeks. */
export function nextOffices(all: Office[], current: OfficeId): Office[] {
  const ladder: OfficeId[] = ['sector', 'district', 'minaloc', 'ombudsman'];
  const at = ladder.indexOf(current);
  return all.filter((o) => o.id !== current && ladder.includes(o.id) && ladder.indexOf(o.id) > at).slice(0, 2);
}

/** Two weeks after a report, the day to follow up. */
export const followUpAt = (at: number) => at + 14 * 864e5;

const FREQ: Record<Evidence['frequency'], string> = { daily: 'every day', weekly: 'every week', monthly: 'every month', rare: 'from time to time', unknown: '' };

export interface Letter { subject: string; body: string }

/**
 * A short, formal letter built only from what the post says. No invented numbers:
 * a fact appears only when the post has it.
 */
export function buildLetter(p: StoredProblem, office: Office, ev: Evidence, sender: string, date: string): Letter {
  const where = p.area || 'our area';
  const pl = placeOf(p.area);
  const copy = office.id !== 'sector' && pl.sector ? `The Executive Secretary, ${pl.sector} Sector` : office.id !== 'district' && office.id !== 'sector' && pl.district ? `The Executive Secretary, ${pl.district} District` : '';
  const subject = `Request for action: ${p.title.replace(/[.!]+$/, '')}`;
  const facts: string[] = [];
  if (ev.affected > 0) facts.push(`${ev.affected} ${ev.affected === 1 ? 'person has' : 'people have'} confirmed they face this problem on Echo.`);
  const often = FREQ[ev.frequency];
  if (often) facts.push(`It happens ${often}.`);
  if (ev.alternative) facts.push(`What people do now: ${ev.alternative.replace(/\.$/, '')}.`);
  if (p.quote) facts.push(`In a resident's words: "${p.quote}"`);
  const lines = [
    `To: ${office.to ?? office.name}`,
    ...(copy ? [`Copy: ${copy}`] : []),
    `Date: ${date}`,
    `Subject: ${subject}`,
    '',
    'Dear Sir or Madam,',
    '',
    `We write about a problem in ${where}. ${p.body ? p.body.trim() : p.title.trim()}`.replace(/\s+$/, ''),
    '',
    ...(facts.length ? ['What we know:', ...facts.map((f) => `- ${f}`), ''] : []),
    `We kindly ask your office to look into this and tell us the next step and a date. We are ready to help, for example by showing the place or joining community work.`,
    '',
    'Yours faithfully,',
    sender.trim() || `Residents of ${where}`,
  ];
  return { subject, body: lines.join('\n') };
}

/** Phone numbers and emails are blocked in a letter too: Echo never carries them. */
export const letterProblem = (text: string) => (hasPhone(text) || /\S+@\S+\.\S+/.test(text) ? 'Please remove phone numbers and emails. Add them yourself when you send it.' : '');

/** A record, on this phone, that the person sent a report: shown on the post as "Reported to ...". */
export interface SentReport { office: OfficeId; name?: string; at: number }
const KEY = (id: string) => `echo:reported:${id}`;

export function loadReports(id: string): SentReport[] {
  try { const v = JSON.parse(localStorage.getItem(KEY(id)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

export function markReported(id: string, office: Office, at = Date.now()) {
  const rest = loadReports(id).filter((r) => r.office !== office.id);
  try { localStorage.setItem(KEY(id), JSON.stringify([...rest, { office: office.id, name: office.name, at }].slice(-10))); } catch { /* ignore */ }
  emit();
}
