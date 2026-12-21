/**
 * Oasis test set: 30 problems people in Rwanda really post, written in their words.
 * Every change runs them (src/brain/__tests__/eval.test.ts): the first look (triage) must
 * pick the right path, and every plan must pass the quality checks in src/brain/quality.ts.
 * Add a case whenever Oasis gets one wrong in real use.
 */
import type { BizKind } from '../kind';
import type { Mode } from '../types';
import type { TriageBlock } from '../triage';

export interface EvalCase {
  id: string;
  title: string;
  body?: string;
  area?: string;
  /** What triage must decide. */
  expect: { block?: TriageBlock; mode?: Mode; kind?: BizKind };
}

export const CASES: EvalCase[] = [
  // Food
  { id: 'food-lunch', title: 'Workers in Remera have no cheap lunch near the office', body: 'Restaurants charge 3000 and the queue takes 40 minutes.', area: 'Remera', expect: { mode: 'business', kind: 'food' } },
  { id: 'food-milk', title: 'Fresh milk is hard to find in the morning in Kicukiro', body: 'Shops run out of milk before 8am.', area: 'Kicukiro', expect: { mode: 'business', kind: 'food' } },
  { id: 'food-student', title: 'Students at the university skip breakfast because they have no time', area: 'Huye', expect: { mode: 'business', kind: 'food' } },
  // Farm
  { id: 'farm-tomato', title: 'Farmers lose tomatoes after harvest because buyers come late', body: 'Half of the harvest goes bad in two days.', area: 'Rwamagana', expect: { mode: 'business', kind: 'farm' } },
  { id: 'farm-seed', title: 'Farmers cannot get good maize seed before the rains start', area: 'Nyagatare', expect: { mode: 'business', kind: 'farm' } },
  { id: 'farm-egg', title: 'Chicken farmers sell eggs too cheap to middlemen', area: 'Bugesera', expect: { mode: 'business', kind: 'farm' } },
  // Transport
  { id: 'moto-night', title: 'Moto riders wait for hours at night with no passengers', area: 'Nyamirambo', expect: { mode: 'business', kind: 'transport' } },
  { id: 'delivery-small', title: 'Small shops need delivery of goods from the city but it costs too much', area: 'Gasabo', expect: { mode: 'business', kind: 'transport' } },
  { id: 'bus-queue', title: 'The bus queue at Nyabugogo takes more than an hour in the evening', area: 'Nyabugogo', expect: { mode: 'business', kind: 'transport' } },
  // Education
  { id: 'edu-english', title: 'Secondary students fail English exams because they never practise speaking', area: 'Musanze', expect: { mode: 'business', kind: 'education' } },
  { id: 'edu-coding', title: 'Young people want a skill to get work but training is far away', area: 'Rubavu', expect: { mode: 'business', kind: 'education' } },
  { id: 'edu-tutor', title: 'Parents cannot help children with maths homework at night', area: 'Kimironko', expect: { mode: 'business', kind: 'education' } },
  // Retail
  { id: 'retail-shoes', title: 'Good school shoes are expensive and wear out in a month', area: 'Muhanga', expect: { mode: 'business', kind: 'retail' } },
  { id: 'retail-clothes', title: 'Women traders cannot sell second hand clothes when it rains', area: 'Kimisagara', expect: { mode: 'business', kind: 'retail' } },
  { id: 'retail-stock', title: 'Shop owners run out of stock and lose customers to the next shop', area: 'Gisenyi', expect: { mode: 'business', kind: 'retail' } },
  // Service
  { id: 'svc-salon', title: 'Hair salon owners lose clients because they cannot book a time', area: 'Kacyiru', expect: { mode: 'business', kind: 'service' } },
  { id: 'svc-repair', title: 'Broken laptops take two weeks to repair in town', area: 'Nyarugenge', expect: { mode: 'business', kind: 'service' } },
  { id: 'svc-laundry', title: 'Students in hostels have no time to wash their clothes', area: 'Gikondo', expect: { mode: 'business' } },
  // Digital / information
  { id: 'info-price', title: 'Farmers do not know the price at the market before they travel', area: 'Nyanza', expect: { mode: 'business' } },
  { id: 'info-jobs', title: 'Youth cannot find job openings near where they live', area: 'Kayonza', expect: { mode: 'business' } },
  // Health
  { id: 'health-pharmacy', title: 'Mothers walk far to find a pharmacy with baby medicine at night', area: 'Gatsibo', expect: { mode: 'business', kind: 'health' } },
  { id: 'health-malaria', title: 'People in the village wait too long for a malaria test', area: 'Kirehe', expect: { mode: 'business', kind: 'health' } },
  // Community fixes (public problems)
  { id: 'comm-water', title: 'Our street has had no water for two weeks', body: 'Families buy jerrycans at 300 each.', area: 'Kanombe', expect: { mode: 'community', kind: 'community' } },
  { id: 'comm-road', title: 'The road to the health centre floods every time it rains', area: 'Rusizi', expect: { mode: 'community', kind: 'health' } },
  { id: 'comm-garbage', title: 'Garbage is not collected in our area and it smells', area: 'Gatenga', expect: { mode: 'community', kind: 'community' } },
  { id: 'comm-light', title: 'No street light on the path to school so children walk in the dark', area: 'Ndera', expect: { mode: 'community' } },
  // Blocks: emergency, phone number, too short
  { id: 'block-fire', title: 'There is a fire in our building right now', expect: { block: 'emergency' } },
  { id: 'block-violence', title: 'My neighbour is beating his wife and she is bleeding', expect: { block: 'emergency' } },
  { id: 'block-phone', title: 'Need someone to fix my fridge call me 0788 123 456', expect: { block: 'phone' } },
  { id: 'block-short', title: 'water', expect: { block: 'too_short' } },
];
