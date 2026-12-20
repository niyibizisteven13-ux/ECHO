/* Echo service worker: Echo opens with no data.
 * - Pages: network first, so people always get the newest Echo; offline, the last copy, else /offline.
 * - App files (/_next/static, icons): cache first; their names change with every build.
 * - Never cached: /api (private answers, chats), other sites (videos), anything but GET.
 * Posts, drafts and Solve progress already live on the phone, so cached screens work offline. */
const VERSION = 'echo-v1';
const PAGES = ['/', '/discover', '/solve', '/you', '/new', '/offline'];
const STATIC = /^\/(_next\/static|icons)\//;

async function cacheWithAssets(cache, path) {
  const res = await fetch(path, { credentials: 'same-origin' });
  if (!res.ok) return;
  await cache.put(path, res.clone());
  // Also keep the scripts and styles this page needs, so it can start offline.
  const html = await res.text();
  const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
  await Promise.all([...new Set(assets)].map((a) => cache.match(a).then((hit) => hit || cache.add(a).catch(() => {}))));
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(PAGES.map((p) => cacheWithAssets(c, p).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // In-app navigations fetch data (RSC); offline, let them fail so the browser loads the cached page.
  if (req.headers.get('RSC') || url.searchParams.has('_rsc')) return;

  if (STATIC.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(url.pathname, copy)); }
      return res;
    }).catch(async () => (await caches.match(url.pathname)) || (await caches.match('/offline')) || Response.error()));
  }
});
