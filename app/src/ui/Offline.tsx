'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/i18n';

/** Starts Tornship's offline helpers (production only for the service worker) and tells screens when the phone is offline. */
export function useOffline(): boolean {
  const [off, setOff] = useState(false);
  useEffect(() => {
    void import('@/lib/offlineStart').then((m) => m.start()).catch(() => {});
    const on = () => setOff(!navigator.onLine);
    on();
    window.addEventListener('online', on); window.addEventListener('offline', on);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', on); };
  }, []);
  return off;
}

/** A small quiet pill at the top while offline. Announced once to screen readers. */
export function OfflineNote() {
  const off = useOffline();
  const t = useT();
  return <p className={'e-offline' + (off ? ' on' : '')} role="status" aria-live="polite">{off ? t('offline.pill') : ''}</p>;
}
