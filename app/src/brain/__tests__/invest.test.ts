import { describe, expect, it } from 'vitest';
import { investBrief } from '../invest';
import { emptyEvidence } from '@/evidence/types';
import { SEEDS } from '@/lib/problems';
import { placeOf } from '@/lib/places';
import { buildLetter, nextOffices, officesFor } from '@/lib/officials';
import { agentRules } from '../agent/agent';

const NONE = { asked: 0, yes: 0, orders: 0, paid: 0, repeat: 0 };
const pitch = SEEDS.find((s) => s.id === 'seed-pitch')!;

describe('Oasis invest brief', () => {
  it('uses only the post numbers and says nobody has paid', () => {
    const b = investBrief(pitch, pitch.evidence!, NONE);
    expect(b.stage).toBe('Tested');
    expect(b.headline).toBe('5 of 5 asked said they would pay. No sales yet.');
    expect(b.facts[0]).toBe('Asks for RWF 150,000 to start.');
    expect(b.risks).toContain('Nobody has paid yet. Saying yes is not paying.');
    expect(b.risks.some((r) => r.includes('sample post'))).toBe(true);
  });
  it('turns the ask into a rough payback, labelled by unit', () => {
    const b = investBrief(pitch, pitch.evidence!, NONE);
    expect(b.money?.text).toMatch(/pay back RWF 150,000/);
    expect(b.money!.units).toBeGreaterThan(0);
  });
  it('moves to Selling after real payments, and Not yet when the stop rule fires', () => {
    expect(investBrief(pitch, pitch.evidence!, { ...NONE, orders: 3, paid: 2 }).stage).toBe('Selling');
    const dead = { ...emptyEvidence(), interviews: 6 };
    expect(investBrief({ title: 'x' }, dead, NONE).stage).toBe('Not yet');
  });
  it('pays in parts that add up to 100 and always keeps Tornship out of the money', () => {
    const b = investBrief(pitch, pitch.evidence!, NONE);
    expect(b.parts.reduce((a, x) => a + x.share, 0)).toBe(100);
    expect(b.safe.join(' ')).toMatch(/Tornship does not hold or move money/);
    expect(JSON.stringify(b)).not.toMatch(/you should invest|guaranteed/i);
  });
});

describe('places and local offices', () => {
  it('knows Kigali sectors, districts and old town names', () => {
    expect(placeOf('Gikondo')).toEqual({ sector: 'Gikondo', district: 'Kicukiro', province: 'Kigali' });
    expect(placeOf('Huye')).toEqual({ district: 'Huye', province: 'Southern' });
    expect(placeOf('Gisenyi')).toEqual({ district: 'Rubavu', province: 'Western' });
    expect(placeOf('Kigali')).toEqual({ province: 'Kigali' });
    expect(placeOf('Somewhere')).toEqual({});
  });
  it('addresses the sector by name and copies it on letters to WASAC', () => {
    const water = SEEDS.find((s) => s.id === 'seed-water')!;
    const offs = officesFor(water);
    expect(offs.map((o) => o.name)).toEqual(['WASAC Group', 'Gikondo Sector office', 'Kicukiro District office', 'MINALOC (via Irembo)']);
    const l = buildLetter(water, offs[0], water.evidence!, '', '1 Jan 2027').body;
    expect(l).toContain('Copy: The Executive Secretary, Gikondo Sector');
    expect(buildLetter(water, offs[1], water.evidence!, '', '1 Jan 2027').body).toContain('To: The Executive Secretary, Gikondo Sector, Kicukiro District');
    expect(nextOffices(offs, 'sector').map((o) => o.id)).toEqual(['district', 'minaloc']);
  });
  it('sends a local road to the district before RTDA', () => {
    expect(officesFor({ title: 'Potholes on our road', area: 'Huye' }).map((o) => o.id).slice(0, 2)).toEqual(['district', 'rtda']);
  });
});

describe('Oasis rules answer Report and Invest questions with the right screen', () => {
  const post = { id: 'seed-water', title: 'No clean water near our street in Gikondo', body: '', category: 'water', area: 'Gikondo', sample: true, metoo: 11, mine: { metoo: false, saved: false, solving: false } };
  const snap = { screen: '/post/seed-water', posts: [post], projects: [], signedIn: false };
  it('names the office in charge and offers Write the letter', async () => {
    const r = await agentRules('Who is in charge of this, and what should my letter ask for?', snap);
    expect(r.text).toContain('WASAC Group');
    expect(r.actions.some((a) => a.route === '/report/seed-water')).toBe(true);
  });
  it('points a backer at the brief and never moves money', async () => {
    const r = await agentRules('Is this idea worth backing? What should I check first?', { ...snap, screen: '/invest/seed-water' });
    expect(r.actions.some((a) => a.route === '/invest/seed-water')).toBe(true);
    expect(r.text).toMatch(/does not hold or move money/);
  });
});

describe('plural', () => {
  it('writes classes, plates and boxes', async () => {
    const { plural } = await import('../invest');
    expect([plural('class'), plural('plate'), plural('box')]).toEqual(['classes', 'plates', 'boxes']);
  });
});
