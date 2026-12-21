'use client';
import { useEffect, useRef, type RefObject } from 'react';

/** Pull a bottom sheet down to close it (phones only; on wide screens it is a dialog). The code loads when a sheet opens. */
export function useSwipeClose(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(max-width: 699px)').matches) return;
    let stop: (() => void) | undefined, gone = false;
    void import('./swipe').then((m) => { if (!gone) stop = m.attach(el, () => close.current()); });
    return () => { gone = true; stop?.(); };
  }, [ref]);
}
