import { beforeEach, describe, expect, it } from 'vitest';
import { _reset, clientIp, ruleFor, take } from '../limit';

beforeEach(_reset);

describe('API abuse limits', () => {
  it('lets a fair number through, then asks to wait', () => {
    for (let i = 0; i < 20; i++) expect(take('a', 20, 0)).toBe(0);
    expect(take('a', 20, 0)).toBeGreaterThan(0);
  });
  it('refills over time and keeps addresses apart', () => {
    for (let i = 0; i < 20; i++) take('a', 20, 0);
    expect(take('b', 20, 0)).toBe(0);
    expect(take('a', 20, 3_000)).toBe(0);
  });
  it('limits Oasis but not signed webhooks', () => {
    expect(ruleFor('/api/oasis/ask')?.perMinute).toBe(20);
    expect(ruleFor('/api/whatsapp/webhook')).toBeUndefined();
    expect(ruleFor('/api/cron/tick')).toBeUndefined();
  });
  it('reads the first forwarded address', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '41.186.1.2, 10.0.0.1' }))).toBe('41.186.1.2');
    expect(clientIp(new Headers())).toBe('local');
  });
});
