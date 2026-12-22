// Loaded after the first screen shows, so the offline helpers cost nothing on first load.
interface Net { saveData?: boolean; effectiveType?: string }
let started = false;
/** Once per visit: the service worker, the rest of the app saved on a good connection, and a catch-up when back online. */
export function start() {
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
