'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/i18n';

interface Net { saveData?: boolean; effectiveType?: string }
let started = false;
/** Once per visit: the service worker, the rest of the app saved on a good connection, and a catch-up when back online. */
function start() {
  if (started) return;
  started = true;
  const catchUp = () => { if (navigator.onLine) void import('@/lib/postPlan').then((m) => m.catchUp()).catch(() => {}); };
  window.addEventListener('online', catchUp);
  catchUp();
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  // Ask the browser to keep Tornship's saved data even when the phone runs low on space.
  void navigator.storage?.persist?.().catch(() => false);
  const net = (navigator as Navigator & { connection?: Net }).connection;
  if (net?.saveData || (net?.effectiveType && /(^|-)(2g|3g)$/.test(net.effectiveType))) return;
  void navigator.serviceWorker.ready.then((reg) => {
    // Sample posts are drawn by the server, so their pages are saved as themselves.
    const warm = () => void import('@/lib/problems').then(({ SEEDS }) => reg.active?.postMessage({ type: 'warm', paths: SEEDS.map((p) => '/post/' + p.id) })).catch(() => {});
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 8000 }); else setTimeout(warm, 3000);
  });
}

/** Starts Tornship's offline helpers (production only for the service worker) and tells screens when the phone is offline. */
export function useOffline(): boolean {
  const [off, setOff] = useState(false);
  useEffect(() => {
    start();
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
