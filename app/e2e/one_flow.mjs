// Browser test at phone size: post a problem in one step, see it full screen, then solve it one tap at a time.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/one_flow.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto(BASE + '/new');
await pg.evaluate(() => localStorage.clear());
await pg.fill('textarea', 'Tomatoes spoil before sunset at our market. We throw away a crate each week.');
await pg.click('.n-post');
await pg.waitForURL(/\/post\//); await pg.waitForTimeout(1000);
const first = pg.locator('.r-slide').first();
if ((await first.locator('.r-title').innerText()) !== 'Tomatoes spoil before sunset at our market.') fail('new post is not shown full screen first');
const metoo = first.getByRole('button', { name: /^Me too/ });
const before = await metoo.getAttribute('aria-label');
await metoo.click(); await pg.waitForTimeout(300);
if ((await metoo.getAttribute('aria-pressed')) !== 'true' || (await metoo.getAttribute('aria-label')) === before) fail('me too did not count');
console.log('PASS: post in one step -> full-screen report -> me too');

await pg.goto(BASE + '/solve/seed-tomato'); await pg.waitForTimeout(1800);
const title = () => pg.locator('h1').innerText();
const tap = async (name) => { await pg.getByRole('button', { name: new RegExp('^' + name) }).click(); await pg.waitForTimeout(350); };

if ((await title()) !== 'Send to 5 people') fail('Oasis did not plan and accept by itself: ' + (await title()));
if (!(await pg.locator('a.o1act[href^="https://wa.me/"]').count())) fail('no WhatsApp button');
await tap('Yes'); await tap('No'); await tap('Yes'); await tap('Yes');
if ((await title()) !== 'Build it') fail('3 yes did not move on: ' + (await title()));
if (!(await pg.locator('a.o1act[href^="https://claude.ai/"]').count())) fail('no Claude button');
await tap('Ready');
if ((await title()) !== 'Make 1 sale') fail('build did not move on');
await tap('Sold');
if ((await title()) !== 'Bring 1 more each') fail('sale did not move on');
await tap('Done');
if ((await title()) !== 'All done') fail('not done');
if (errs.length) fail(errs.join('\n'));
console.log('PASS: plan by Oasis -> send -> 3 yes -> build -> sale -> grow -> done');
await b.close();
