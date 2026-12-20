// Offline: after one visit, Echo opens with no connection. Tabs load from the phone,
// unseen screens show "You're offline", and the pill says posts are saved.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/offline.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3111';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const pg = await ctx.newPage();
const fail = (m) => { console.log('FAIL: ' + m); process.exitCode = 1; };

await pg.goto(BASE + '/');
await pg.evaluate(() => navigator.serviceWorker.ready);
await pg.waitForFunction(() => caches.has('echo-v1'));
await pg.waitForTimeout(1500); // let install finish caching the tabs and their files
await ctx.setOffline(true);

await pg.goto(BASE + '/discover');
if (!(await pg.getByRole('searchbox', { name: 'Search' }).isVisible())) fail('Discover did not open offline');
if (!(await pg.getByText('Offline · saved on this phone').isVisible())) fail('no offline pill');
await pg.goto(BASE + '/');
if (!(await pg.locator('article').first().isVisible())) fail('Home feed did not open offline');
await pg.goto(BASE + '/post/never-opened-here');
if (!(await pg.getByRole('heading', { name: "You're offline" }).isVisible())) fail('unseen screen did not show "You\'re offline"');
// The API is never served from the cache.
const api = await pg.evaluate(() => fetch('/api/embed?url=x').then(() => 'answered', () => 'failed'));
if (api !== 'failed') fail('an /api answer came from the cache');

await ctx.setOffline(false);
await pg.goto(BASE + '/discover');
await pg.waitForTimeout(400);
if (await pg.getByText('Offline · saved on this phone').isVisible()) fail('pill stayed after coming back online');
await b.close();
if (!process.exitCode) console.log('PASS: offline -> tabs open from the phone, unseen screens say "You\'re offline", API never cached, pill clears online');
