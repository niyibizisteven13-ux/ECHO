/* Tornship's service worker: the app opens at once, with or without a connection, like WhatsApp.
 * - Pages: saved copy first (no waiting), then a quiet refresh in the background, so the next open is newest.
 * - Pages with an id (a post, a Solve, a chat...): every one of them is the same page, filled in on the phone from
 *   the phone's own data. One saved copy of each opens any id, even one never opened here. Online, the exact page
 *   is still fetched in the background and kept.
 * - App files (/_next/static, icons): saved first; their names change with every build. Every page's files are
 *   kept with the page, so an older saved page always has what it needs.
 * - Video stills: a small number are kept so the feed has pictures offline (only when the platform allows it).
 * - Public readings (what Oasis read about a video, a video's YouTube comments): newest when online, saved copy
 *   offline. Everything else under /api (private answers, chats, Oasis) is never saved.
 * - Other sites (video players), anything but GET: never touched.
 * Posts, drafts and Solve progress already live on the phone, so saved screens work fully offline. */
const VERSION = 'echo-v2';
const PICS = 'echo-pics-v1';
const READS = 'echo-reads-v1';
const KEEP = [VERSION, PICS, READS];
const MAX_PICS = 80;
const MAX_READS = 120;

/** Saved at install: the tabs and the offline screen. */
const PAGES = ['/', '/discover', '/solve', '/you', '/new', '/offline'];
/** Saved later, only on a good connection without Data Saver (the page asks, see Offline.tsx). */
const MORE = ['/oasis', '/pro', '/settings', '/settings/oasis', '/rules', '/terms', '/privacy', '/join', '/login', '/connect',
  '/contributors', '/contributors/desk', '/contributors/desk/post', '/contributors/desk/posts', '/contributors/desk/analyse', '/contributors/desk/notifications'];

/** Pages with an id. The shell id never names real data; it is swapped for the id asked for. */
const SHELL_ID = 'echo-offline-shell';
const SHAPES = [
  { re: /^\/post\/([^/]+)$/, base: '/post/' },
  { re: /^\/solve\/([^/]+)$/, base: '/solve/' },
  { re: /^\/team\/([^/]+)$/, base: '/team/' },
  { re: /^\/help\/ask\/([^/]+)$/, base: '/help/ask/' },
  { re: /^\/help\/([^/]+)$/, base: '/help/' },
  { re: /^\/invest\/([^/]+)$/, base: '/invest/' },
  { re: /^\/report\/([^/]+)$/, base: '/report/' },
];
const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;
/** Sample posts (lib/problems.ts SEEDS) are drawn by the server too, so their pages differ from the shell: they are
 * fetched and saved as themselves, and the shell is used for them only when there is no connection.
 * When posts move to the database and the server draws them, this goes for every post. */
const SERVER_DRAWN = /^seed-/;
const STATIC = /^\/(_next\/static|icons)\//;
const PUBLIC_READS = ['/api/oasis/video', '/api/comments'];
/** Platforms whose stills are kept (the still is drawn from the video id, see ui/EmbedStill.tsx). */
const STILL_HOSTS = ['i.ytimg.com'];

const shellOf = (path) => {
  for (const s of SHAPES) {
    const m = path.match(s.re);
    if (m && !(s.base === '/help/' && m[1] === 'ask')) return { shell: s.base + SHELL_ID, id: m[1] };
  }
  return null;
};

async function cacheWithAssets(cache, path) {
  const res = await fetch(path, { credentials: 'same-origin' });
  if (!res.ok || res.redirected) return null;
  await cache.put(path, res.clone());
  // Also keep the scripts and styles this page needs, so it can start offline.
  const html = await res.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
  await Promise.all([...new Set(assets)].map((a) => cache.match(a).then((hit) => hit || cache.add(a).catch(() => {}))));
  return res;
}

async function saveAll(paths) {
  const c = await caches.open(VERSION);
  for (const p of paths) {
    if (await c.match(p)) continue;
    await cacheWithAssets(c, p).catch(() => {});
  }
}

self.addEventListener('install', (e) => {
  const shells = SHAPES.map((s) => s.base + SHELL_ID);
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all([...PAGES, ...shells].map((p) => cacheWithAssets(c, p).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// The page asks for the rest of the app once the connection is good (never on Data Saver or 2G/3G).
// It also names the sample posts' pages (only paths of pages with an id are accepted).
self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'warm') return;
  const extra = (Array.isArray(e.data.paths) ? e.data.paths : []).filter((p) => typeof p === 'string' && shellOf(p)).slice(0, 40);
  e.waitUntil(saveAll([...MORE, ...extra]));
});

/** Keep a cache small: the oldest entries go first. */
async function trim(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => c.delete(k)));
}

/** A saved page with an id, for another id. The id appears only as a quoted value in the page's data. */
async function fromShell(shellPath, id) {
  if (!SAFE_ID.test(id)) return null;
  const hit = await caches.match(shellPath);
  if (!hit) return null;
  const html = (await hit.text()).split(SHELL_ID).join(id);
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

/** Refresh one page in the background and keep its files. */
const refresh = (path) => caches.open(VERSION).then((c) => cacheWithAssets(c, path)).catch(() => null);

async function page(e, url) {
  const path = url.pathname;
  const saved = await caches.match(path, { cacheName: VERSION });
  if (saved) {
    e.waitUntil(refresh(path));
    return saved;
  }
  const s = shellOf(path);
  let id = '';
  try { id = s ? decodeURIComponent(s.id) : ''; } catch { /* not an id */ }
  if (s && !SERVER_DRAWN.test(id)) {
    const made = await fromShell(s.shell, id);
    if (made) {
      e.waitUntil(refresh(path));
      return made;
    }
  }
  try {
    const res = await fetch(e.request);
    if (res.ok && !res.redirected) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then((c) => c.put(path, copy))); }
    return res;
  } catch {
    return (s && (await fromShell(s.shell, id))) || (await caches.match('/offline')) || Response.error();
  }
}

/** A video still: kept when the platform allows reading it, so it is never a blind (opaque) entry. */
async function still(req) {
  const hit = await caches.match(req.url, { cacheName: PICS });
  if (hit) return hit;
  try {
    const res = await fetch(req.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (res.ok) {
      const copy = res.clone();
      caches.open(PICS).then((c) => c.put(req.url, copy)).then(() => trim(PICS, MAX_PICS)).catch(() => {});
    }
    return res;
  } catch {
    return fetch(req); // the platform does not allow reading it: show it, keep nothing
  }
}

/** Public readings: newest online, saved copy offline. */
async function reading(req) {
  try {
    const res = await fetch(req);
    if (res.status === 200) {
      const copy = res.clone();
      caches.open(READS).then((c) => c.put(req, copy)).then(() => trim(READS, MAX_READS)).catch(() => {});
    }
    return res;
  } catch {
    return (await caches.match(req, { cacheName: READS })) || Response.error();
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (req.destination === 'image' && STILL_HOSTS.includes(url.hostname)) e.respondWith(still(req));
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    if (PUBLIC_READS.includes(url.pathname)) e.respondWith(reading(req));
    return;
  }
  // In-app navigations fetch data (RSC); offline, let them fail so the browser loads the saved page.
  if (req.headers.get('RSC') || url.searchParams.has('_rsc')) return;

  if (STATIC.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  if (req.mode === 'navigate') e.respondWith(page(e, url));
});
