import { describe, expect, it } from 'vitest';
import { buildKit, publicContext } from '../oasis';
import { dropFilled, kitNorm, makePlan, nameIdeas, problemModel } from '../model';

const moto = { title: 'Moto riders lose money because fuel prices change daily', body: 'Riders fill up without knowing the price at the next station.' };
const water = { title: 'No clean water near our street in Gikondo', body: 'Women walk far every morning.' };

describe('problemModel', () => {
  it('treats moto fuel prices as a business with information way', () => {
    const m = problemModel(moto);
    expect(m.mode).toBe('business');
    expect(m.way).toBe('Give information');
    expect(m.who).toBe('Moto riders');
  });
  it('treats water as a community fix', () => {
    expect(problemModel(water).mode).toBe('community');
  });
});

describe('makePlan', () => {
  const m = problemModel(moto);
  it('starts with the Oasis plan until a kit is saved', () => {
    const plan = makePlan({ talks: 0, metoo: 1 }, m, { canSet: true, hasKit: false });
    expect(plan[0]).toBe('auto');
    expect(plan.includes('price')).toBe(true);
  });
  it('skips the plan for people who cannot edit, or once a kit exists', () => {
    expect(makePlan({ talks: 0, metoo: 1 }, m, { canSet: false, hasKit: false })).not.toContain('auto');
    expect(makePlan({ talks: 0, metoo: 1 }, m, { canSet: true, hasKit: true })).not.toContain('auto');
  });
  it('community fixes have no price, sell or earn missions', () => {
    const plan = makePlan({ talks: 0, metoo: 0 }, problemModel(water), { canSet: true, hasKit: true });
    expect(plan).not.toContain('price');
    expect(plan).not.toContain('sell');
  });
  it('drops idea and name after the plan is accepted', () => {
    const plan = dropFilled(makePlan({ talks: 0, metoo: 0 }, m, { canSet: true, hasKit: false }));
    expect(plan).not.toContain('idea');
    expect(plan).not.toContain('name');
  });
});

describe('kitNorm', () => {
  it('strips phone numbers and clamps numbers', () => {
    const k = kitNorm({ say: 'Call me on +250 788 123 456 now. Reply YES or NO', price: -5, cost: 'abc', needs: ['a', 'b', 'c', 'd'] }, moto, problemModel(moto));
    expect(k.say).not.toMatch(/788/);
    expect(k.price).toBe(0);
    expect(k.cost).toBe(0);
    expect(k.needs).toHaveLength(3);
  });
  it('forces price to 0 for community problems', () => {
    expect(kitNorm({ price: 5000 }, water, problemModel(water)).price).toBe(0);
  });
});

describe('buildKit', () => {
  it('uses the model answer when available', async () => {
    const k = await buildKit(moto, { json: async () => ({ who: 'Moto riders', name: 'Pump Wise', price: 1500, cost: 200, idea: { title: 'Fuel price list', how: 'Text it each morning' } }) });
    expect(k.fallback).toBeUndefined();
    expect(k.name).toBe('PumpWise');
    expect(k.price).toBe(1500);
  });
  it('falls back without a model or when the model fails', async () => {
    expect((await buildKit(moto, null)).fallback).toBe(true);
    expect((await buildKit(moto, { json: async () => { throw new Error('down'); } })).fallback).toBe(true);
  });
  it('sends only public facts to the model', async () => {
    let seen = '';
    await buildKit({ ...moto, area: 'Kigali' }, { json: async (i) => { seen = i; return {}; } });
    expect(seen).toContain('Kigali');
    expect(publicContext(moto)).not.toHaveProperty('phone');
  });
});

describe('nameIdeas', () => {
  it('returns three names', () => {
    expect(nameIdeas(moto)).toHaveLength(3);
  });
});
