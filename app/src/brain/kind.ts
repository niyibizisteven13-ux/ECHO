import type { Problem } from './types';

/** The kinds of idea Echo has a playbook for. Kept apart from the playbooks so screens that only need the kind stay light. */
export type BizKind = 'food' | 'farm' | 'transport' | 'education' | 'retail' | 'service' | 'digital' | 'health' | 'community';

const WORDS: Array<[BizKind, string[]]> = [
  ['health', ['health', 'clinic', 'hospital', 'medicine', 'pharmacy', 'sick', 'doctor', 'nurse', 'malaria', 'pregnan', 'baby']],
  ['community', ['water', 'road', 'toilet', 'sanitation', 'waste', 'garbage', 'drainage', 'flood', 'street light', 'public']],
  ['food', ['food', 'lunch', 'meal', 'restaurant', 'cook', 'breakfast', 'snack', 'bakery', 'bread', 'juice', 'milk']],
  ['farm', ['farm', 'farmer', 'harvest', 'crop', 'tomato', 'potato', 'maize', 'beans', 'banana', 'coffee', 'cow', 'chicken', 'egg', 'seed', 'fertili']],
  ['transport', ['moto', 'rider', 'bus', 'taxi', 'transport', 'ride', 'delivery', 'deliver', 'travel', 'bike']],
  // Things people buy for school are a shop, not a class.
  ['retail', ['shoes', 'clothes', 'uniform', 'boutique']],
  // A print shop near a campus is a service, not a class.
  ['service', ['printing', 'photocop']],
  ['education', ['homework', 'maths', 'math ', 'school', 'student', 'class', 'learn', 'teach', 'tutor', 'exam', 'english', 'course', 'skill', 'training']],
  ['digital', ['app', 'online', 'website', 'information', 'data', 'sms', 'whatsapp', 'internet', 'balance', 'digital', 'know the price']],
  ['retail', ['shop', 'sell', 'stock', 'clothes', 'shoes', 'phone case', 'airtime', 'boutique', 'market', 'buy']],
  ['service', ['repair', 'clean', 'salon', 'hair', 'tailor', 'print', 'laundry', 'fix', 'plumb', 'electric', 'mechanic']],
];

/** Pick the playbook for a problem. Order matters: safety (health) and community first. */
export function businessKind(p: Pick<Problem, 'title' | 'body' | 'category'>): BizKind {
  const t = ` ${p.title} ${p.body ?? ''} ${p.category ?? ''} `.toLowerCase();
  for (const [k, ws] of WORDS) if (ws.some((w) => t.includes(w))) return k;
  return 'service';
}

/** How each kind is named to people. */
export const BIZ_LABELS = ['Food', 'Farm', 'Transport', 'Learning', 'Shop', 'Service', 'Information', 'Health', 'Community'];
