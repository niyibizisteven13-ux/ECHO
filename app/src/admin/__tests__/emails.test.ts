import { describe, expect, it } from 'vitest';
import { adminList, isAdminEmail } from '../emails';

describe('admin emails', () => {
  const list = adminList(' Owner@Example.com, not-an-email ,second@example.org');
  it('reads the server list, lower case, real emails only', () => {
    expect(list).toEqual(['owner@example.com', 'second@example.org']);
    expect(adminList(undefined)).toEqual([]);
  });
  it('only a confirmed email on the list', () => {
    expect(isAdminEmail('OWNER@example.com', true, list)).toBe(true);
    expect(isAdminEmail('owner@example.com', false, list)).toBe(false);
    expect(isAdminEmail('someone@example.com', true, list)).toBe(false);
    expect(isAdminEmail(null, true, list)).toBe(false);
  });
});
