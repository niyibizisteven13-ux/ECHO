import { beforeEach, describe, expect, it, vi } from 'vitest';

/** A plain localStorage for the node test runner. */
function fakeStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}

/** Each test is a fresh visit: a new copy of the module, the phone's storage kept or not. */
const visit = async () => { vi.resetModules(); return import('@/pro/intro'); };

describe('Pro introduction, shown once', () => {
  beforeEach(() => { vi.stubGlobal('localStorage', fakeStorage()); });

  it('shows to someone new, and stays while they read it', async () => {
    const m = await visit();
    expect(m.wantsProIntro()).toBe(true);
    m.markProIntroSeen(1);
    expect(m.wantsProIntro()).toBe(true);
  });

  it('never shows again on the next visit once seen', async () => {
    (await visit()).markProIntroSeen(1);
    expect((await visit()).wantsProIntro()).toBe(false);
  });

  it('goes at once when closed', async () => {
    const m = await visit();
    m.markProIntroSeen(1);
    m.closeProIntro(2);
    expect(m.wantsProIntro()).toBe(false);
    expect((await visit()).wantsProIntro()).toBe(false);
  });

  it('is not shown to someone who is already Pro', async () => {
    localStorage.setItem('echo:pro', JSON.stringify({ since: 1, practice: true }));
    expect((await visit()).wantsProIntro()).toBe(false);
  });

  it('uses the same key that becoming Pro writes', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync(new URL('../earn.ts', import.meta.url), 'utf8')).toContain("const KEY = 'echo:pro'");
  });
});
