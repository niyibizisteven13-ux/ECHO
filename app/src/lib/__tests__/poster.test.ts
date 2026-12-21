import { describe, expect, it } from 'vitest';
import { SEEDS } from '@/lib/problems';

describe('poster name', () => {
  it('sample posts get no made-up names', () => {
    for (const s of SEEDS) expect(s.by).toBeUndefined();
  });
});
