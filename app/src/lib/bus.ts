'use client';
import { useEffect, useState } from 'react';

const EVT = 'echo:change';
/** Tell every screen that local data changed. */
export const emit = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVT)); };

/**
 * Read from localStorage after the page has loaded, and read again whenever data changes.
 * The first render uses `initial`, so the server and the browser agree.
 */
export function useLocal<T>(read: () => T, initial: T, deps: ReadonlyArray<unknown> = []): T {
  const [v, set] = useState<T>(initial);
  useEffect(() => {
    const go = () => set(read());
    go();
    window.addEventListener(EVT, go);
    window.addEventListener('storage', go);
    return () => { window.removeEventListener(EVT, go); window.removeEventListener('storage', go); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}
