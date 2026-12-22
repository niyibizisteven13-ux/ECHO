// Offline: after one visit, Tornship opens with no connection, like WhatsApp. Tabs load from the phone,
// any post opens (even one never opened here), the rest of the app is saved on a good connection,
// unknown screens show "You're offline", the pill says posts are saved, and a post shared offline
// gets its Oasis plan once the phone is back online.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/offline.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3111';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const pg = await ctx.newPage();
const fail = (m) => { console.log('FAIL: ' + m); process.exitCode = 1; };
pg.on('pageerror', (e) => fail('page error at ' + pg.url() + ': ' + e.message.slice(0, 120)));

await pg.goto(BASE + '/');
await pg.evaluate(() => navigator.serviceWorker.ready);
await pg.waitForFunction(() => caches.has('echo-v2'));
await pg.waitForTimeout(1500); // let install finish caching the tabs and their files
await pg.reload(); // now controlled: the page asks for the rest of the app
await pg.waitForFunction(() => caches.open('echo-v2').then((c) => Promise.all([c.match('/settings'), c.match('/post/seed-print')])).then((h) => h.every(Boolean)), null, { timeout: 20000 })
  .catch(() => fail('the rest of the app was not saved on a good connection'));
await ctx.setOffline(true);

await pg.goto(BASE + '/discover');
if (!(await pg.getByRole('searchbox', { name: 'Search' }).isVisible())) fail('Discover did not open offline');
if (!(await pg.getByText('Offline · saved on this phone').isVisible())) fail('no offline pill');
await pg.goto(BASE + '/');
if (!(await pg.locator('article').first().isVisible())) fail('Home feed did not open offline');
// A sample post (saved in the background) and one of the phone's own posts never opened here.
await pg.goto(BASE + '/post/seed-print');
if (!(await pg.locator('.pd-one article').first().isVisible())) fail('a sample post did not open offline');
await pg.evaluate(() => {
  const p = { id: 'mine-1', at: Date.now(), title: 'Bus stop in Nyamata has no shade', body: 'People wait in the sun.', category: 'transport', area: 'Bugesera' };
  localStorage.setItem('echo:problems', JSON.stringify([p, ...JSON.parse(localStorage.getItem('echo:problems') || '[]')]));
});
await pg.goto(BASE + '/post/mine-1');
await pg.waitForTimeout(300);
if (!(await pg.locator('.pd-one').innerText()).includes('Bus stop in Nyamata has no shade')) fail('my own post, never opened here, did not open offline');
await pg.goto(BASE + '/settings');
if (!(await pg.locator('main h1, h1').first().isVisible())) fail('Settings (saved in the background) did not open offline');
await pg.goto(BASE + '/no-such-screen');
if (!(await pg.getByRole('heading', { name: "You're offline" }).isVisible())) fail('unknown screen did not show "You\'re offline"');
// The API is never served from the cache.
const api = await pg.evaluate(() => fetch('/api/embed?url=x').then(() => 'answered', () => 'failed'));
if (api !== 'failed') fail('an /api answer came from the cache');

// A post shared with no connection waits for Oasis; back online, its plan is built.
await pg.goto(BASE + '/');
await pg.evaluate(() => {
  const p = { id: 'off-1', at: Date.now(), title: 'No clean water at the market in Musanze', body: 'Sellers walk far to fetch water.', category: 'water', area: 'Musanze' };
  localStorage.setItem('echo:problems', JSON.stringify([p, ...JSON.parse(localStorage.getItem('echo:problems') || '[]')]));
  localStorage.setItem('echo:plan-wait', JSON.stringify(['off-1']));
});
await ctx.setOffline(false);
await pg.waitForFunction(() => !localStorage.getItem('echo:plan-wait') && !!localStorage.getItem('echo:solve:off-1'), null, { timeout: 15000 })
  .catch(() => fail('a post shared offline did not get its plan back online'));
await pg.goto(BASE + '/discover');
await pg.waitForTimeout(400);
if (await pg.getByText('Offline · saved on this phone').isVisible()) fail('pill stayed after coming back online');
await b.close();
if (!process.exitCode) console.log('PASS: offline -> tabs open from the phone, any post opens, rest of app saved, unknown screens say "You\'re offline", private API never cached, offline post planned when back, pill clears online');
