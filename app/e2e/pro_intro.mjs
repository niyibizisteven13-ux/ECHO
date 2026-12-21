// The Pro introduction in the Home feed, at phone size: after the first two posts, the real standard's numbers,
// shown once (gone after it was seen, closed or opened), never to a Pro, never outside "For you".
// Needs a running app (see a11y.mjs).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
const fresh = async (extra) => {
  await pg.goto(BASE + '/');
  await pg.evaluate((extra) => { localStorage.clear(); localStorage.setItem('echo:contact', '{"kind":"skip"}'); if (extra) localStorage.setItem(extra[0], extra[1]); }, extra);
  await pg.reload(); await pg.waitForTimeout(900);
};
const card = () => pg.locator('section.pi');
const pi = pg.getByRole('heading', { name: 'Pro is earned.' });

// New phone: the card is the third thing in the feed and shows the standard from standard.ts.
await fresh();
if (!(await pi.count())) fail('no Pro introduction for a new phone');
const pos = await pg.locator('.f-list > *').evaluateAll((els) => els.findIndex((e) => e.matches('section.pi')));
if (pos !== 2) fail('introduction should follow the first two posts, at ' + pos);
const std = (await pg.locator('.pi-std').innerText()).replace(/\s+/g, ' ');
for (const s of ['10 posts', '3 proven', '20 answers', '3 solved', '30 days']) if (!std.includes(s)) fail('standard missing ' + s + ': ' + std);
for (const s of ['Earn', 'The badge', 'Real impact']) if (!(await card().getByText(s, { exact: true }).count())) fail('benefit missing: ' + s);
if (!(await card().getByText(/no money moves yet/).count())) fail('practice note missing');

// Seen once on screen: it stays while being read, then never again.
await card().scrollIntoViewIfNeeded(); await pg.waitForTimeout(600);
await pg.getByRole('button', { name: 'Proven' }).click(); await pg.waitForTimeout(200);
if (await pi.count()) fail('introduction outside For you');
await pg.getByRole('button', { name: 'For you' }).click(); await pg.waitForTimeout(300);
if (!(await pi.count())) fail('introduction vanished while being read');
await pg.reload(); await pg.waitForTimeout(900);
if (await pi.count()) fail('introduction shown twice');

// Closed with the X: gone at once and for good.
await fresh();
await card().getByRole('button', { name: 'Close' }).click();
if (await pi.count()) fail('close did not hide it');
await pg.reload(); await pg.waitForTimeout(900);
if (await pi.count()) fail('closed introduction came back');

// Opening it goes to the Professional dashboard and ends it.
await fresh();
await card().getByRole('link', { name: 'See the standard' }).click();
await pg.waitForURL(/\/pro$/);
await pg.goto(BASE + '/'); await pg.waitForTimeout(900);
if (await pi.count()) fail('introduction shown again after opening it');

// A signed-in member sees how far along they are; a Pro never sees it.
await fresh(['echo:account', JSON.stringify({ id: 'a1', name: 'Aline', roles: [], topics: [], verified: false, createdAt: Date.now() - 15 * 86400000 })]);
if (!(await card().getByText(/You are \d+% of the way\./).count())) fail('no progress line for a member');
await fresh(['echo:pro', JSON.stringify({ since: 1, practice: true })]);
if (await pi.count()) fail('introduction shown to a Pro');

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
console.log('PASS: Pro introduction -> after 2 posts -> real standard -> seen once / closed / opened -> never for a Pro');
