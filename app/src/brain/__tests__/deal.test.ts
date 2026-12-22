import { describe, expect, it } from 'vitest';
import { agreementText, cleanTerms, dealLines, nextStep, steps, suggestDeal, termsShort } from '../deal';
import { hasPhone } from '@/lib/privacy';

describe('invest model', () => {
  it('keeps terms inside the limits', () => {
    expect(cleanTerms({ kind: 'loan', months: 99 })).toEqual({ kind: 'loan', months: 36 });
    expect(cleanTerms({ kind: 'sales', pct: 0 })).toEqual({ kind: 'sales', pct: 10 });
    expect(cleanTerms({ kind: 'share', pct: 80 })).toEqual({ kind: 'share', pct: 49 });
    expect(cleanTerms({ kind: 'gift', months: 4 })).toEqual({ kind: 'gift' });
    expect(cleanTerms(null).kind).toBe('loan');
  });

  it('never asks an untested idea to owe money', () => {
    expect(suggestDeal('Idea').terms.kind).toBe('gift');
    expect(suggestDeal('Not yet').terms.kind).toBe('gift');
    expect(suggestDeal('Tested').terms.kind).toBe('loan');
    expect(suggestDeal('Selling').terms.kind).toBe('sales');
  });

  it('turns terms into numbers anyone can check', () => {
    expect(dealLines(150000, { kind: 'loan', months: 6 })[1]).toContain('RWF 25,000 a month');
    expect(dealLines(100000, { kind: 'sales', pct: 10 })[0]).toContain('until RWF 150,000 is back');
    expect(dealLines(100000, { kind: 'sales', pct: 10 })[1]).toContain('RWF 10,000');
    expect(dealLines(200000, { kind: 'share', pct: 10 })[1]).toContain('RWF 2,000,000');
    expect(termsShort({ kind: 'loan', months: 1 })).toBe('Loan, 1 month');
  });

  it('walks the steps in order and ends', () => {
    expect(nextStep('loan', 'sent')).toBe('yes');
    expect(nextStep('loan', 'paid3')).toBe('back');
    expect(nextStep('loan', 'back')).toBeNull();
    expect(nextStep('gift', 'paid3')).toBeNull();
    expect(nextStep('sales', 'no')).toBeNull();
    expect(steps('gift')).not.toContain('back');
  });

  it('writes an agreement with blanks for names, no phone, and Tornship outside it', () => {
    const doc = agreementText({ title: 'Pitch: print service', amount: 150000, uses: ['Printer'], terms: { kind: 'loan', months: 6 }, date: Date.UTC(2026, 11, 21, 23, 30), units: 'pages' });
    expect(doc).toMatch(/^AGREEMENT TO BACK: print service/);
    expect(doc).toContain('22 December 2026'); // Kigali is UTC+2
    expect(doc).toContain('6 equal monthly payments');
    expect(doc).toContain('first 10 pages');
    expect(doc).toContain('Tornship is not part of this agreement');
    expect(doc).toContain('full name ______');
    expect(hasPhone(doc)).toBe(false);
  });
});
