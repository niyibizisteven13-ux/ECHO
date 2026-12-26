// Home "For you" like Instagram: grey cards until the phone's data is read, then a ranked feed that holds still
// (followed topics and area first, posts seen on an earlier visit lower), "New posts" for posts that arrive later,
// pull down to refresh on a phone, two-line captions with "… more", and a sound button on YouTube previews.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await ctx.route(/youtube-nocookie\.com\/embed/, (r) => r.fulfill({ contentType: 'text/html', body: '<html><body style="margin:0;background:#222"><script>addEventListener("message",(e)=>{try{const d=JSON.parse(e.data);if(d.func)parent.postMessage({fake:d.func},"*")}catch{}})</script></body></html>' }));
await ctx.route(/ytimg|tiktok|instagram/, (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { window.__cmds = []; addEventListener('message', (e) => { if (e.data && e.data.fake) window.__cmds.push(e.data.fake); }); });

// The server's page shows grey cards, never a feed that jumps into a new order.
const html = await (await fetch(BASE + '/')).text();
if (!html.includes('f-skel')) fail('Home does not start with loading cards');

await pg.goto(BASE + '/');
const long = 'Every morning the queue at the only water point in our cell is longer than the day before, and the pump breaks twice a week, so families walk to the valley and children miss school because they carry jerrycans for hours.';
await pg.evaluate(({ long }) => {
  localStorage.clear();
  const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
  const at = Date.now() - 3 * 86400000;
  const mk = (id, i, category, area, extra = {}) => ({ id, at: at - i * 60000, title: 'Post ' + id, category, area, anon: true, origin: 'direct', evidence: ev, ...extra });
  localStorage.setItem('echo:problems', JSON.stringify([
    mk('food1', 0, 'food', 'Musanze'),
    mk('seen1', 1, 'food', 'Musanze'),
    mk('water1', 2, 'water', 'Huye', { body: long }),
    mk('yt1', 3, 'food', 'Musanze', { media: { kind: 'embed', embed: { platform: 'youtube', id: 'yyyyyyyyyy1', url: 'https://www.youtube.com/watch?v=yyyyyyyyyy1', shape: 'wide', ratio: 16 / 9 } } }),
  ]));
  localStorage.setItem('echo:account', JSON.stringify({ name: 'Aline', topics: ['water'], area: 'Huye', roles: [], at: Date.now() }));
  localStorage.setItem('echo:seen', JSON.stringify({ seen1: Date.now() - 2 * 3600000 }));
}, { long });
await pg.reload(); await pg.waitForTimeout(1200);
const order = async () => (await pg.locator('.f-list article').evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))).filter((t) => t.startsWith('Post '));
let o = await order();
if (o[0] !== 'Post water1') fail('followed topic and area not first: ' + o.join(', '));
if (o.indexOf('Post seen1') < o.indexOf('Post food1') || o.indexOf('Post seen1') < o.indexOf('Post yt1')) fail('a post seen on an earlier visit did not drop: ' + o.join(', '));

// Two lines and "… more"; a tap shows it all.
const cap = pg.locator('article[aria-label="Post water1"] .f-quote');
const h1 = await cap.evaluate((e) => e.clientHeight);
await pg.locator('article[aria-label="Post water1"]').getByRole('button', { name: /more/ }).click();
const h2 = await cap.evaluate((e) => e.clientHeight);
if (!(h2 > h1)) fail('"… more" did not open the caption');

// Tapping Me too never reorders the feed while reading.
await pg.locator('article[aria-label="Post food1"] [data-k=metoo]').click();
await pg.waitForTimeout(300);
if ((await order()).join() !== o.join()) fail('feed moved after a tap');

// A post that arrives from elsewhere waits behind "New posts".
await pg.evaluate(() => {
  const xs = JSON.parse(localStorage.getItem('echo:problems'));
  xs.unshift({ id: 'late1', at: Date.now() - 600000, title: 'Post late1', category: 'food', area: 'Musanze', anon: true, origin: 'direct', source: { name: 'Elsewhere' }, evidence: xs[0].evidence });
  localStorage.setItem('echo:problems', JSON.stringify(xs));
  window.dispatchEvent(new Event('echo:change'));
});
const newBtn = pg.getByRole('button', { name: 'New posts' });
await newBtn.waitFor({ timeout: 3000 }).catch(() => fail('"New posts" did not show'));
if ((await order()).includes('Post late1')) fail('new post jumped into the feed without a tap');
await newBtn.click(); await pg.waitForTimeout(400);
o = await order();
if (!o.includes('Post late1')) fail('"New posts" did not bring it in');
if (await newBtn.count()) fail('"New posts" stayed after refresh');

// Pull down at the top to refresh (touch).
await pg.evaluate(() => window.scrollTo(0, 0));
const cdp = await ctx.newCDPSession(pg);
const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }] });
await touch('touchStart', 200); for (let y = 220; y <= 400; y += 30) await touch('touchMove', y); await touch('touchEnd');
await pg.getByRole('status').filter({ hasText: 'Refreshing' }).waitFor({ timeout: 2000 }).catch(() => fail('pull to refresh did not refresh'));

// YouTube preview: one tap for sound through YouTube's own player API.
await pg.locator('article[aria-label="Post yt1"]').scrollIntoViewIfNeeded();
await pg.waitForTimeout(1500);
const snd = pg.locator('article[aria-label="Post yt1"]').getByRole('button', { name: 'Turn sound on' });
await snd.waitFor({ timeout: 4000 }).catch(() => fail('no sound button on the YouTube preview'));
await snd.click(); await pg.waitForTimeout(300);
if (!(await pg.evaluate(() => window.__cmds.includes('unMute')))) fail('sound tap did not reach YouTube');
await pg.locator('article[aria-label="Post yt1"]').getByRole('button', { name: 'Turn sound off' }).waitFor();

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
console.log('PASS: loading cards, For you ranked (topics, area, seen lower) and still while tapping, New posts, pull to refresh, "… more", YouTube sound button');
