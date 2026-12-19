// Browser test at phone size: post like TikTok (capture, caption), see it like Instagram, check what Oasis will send, then solve one tap at a time.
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
// Capture, like TikTok: text card first, then the caption screen.
await pg.getByRole('button', { name: 'Text', exact: true }).click();
await pg.fill('.k-type', 'Tomatoes spoil before sunset at our market. We throw away a crate each week.');
await pg.getByRole('button', { name: 'Colour 3' }).click();
await pg.getByRole('button', { name: 'Next' }).click();
if (!(await pg.locator('.c-text').inputValue()).startsWith('Tomatoes')) fail('caption did not keep the text');
await pg.click('.c-post');
// Once: where Echo's bot sends replies. A wrong number is refused, a Rwanda number is kept.
await pg.getByRole('heading', { name: 'Get replies' }).waitFor();
await pg.getByLabel('WhatsApp number or email').fill('075 000 0000');
await pg.getByRole('button', { name: 'Save' }).click();
if (!(await pg.locator('.n-err').innerText()).includes('Rwanda number')) fail('bad number not refused');
await pg.getByLabel('WhatsApp number or email').fill('078 123 4567');
await pg.getByRole('button', { name: 'Save' }).click();
await pg.waitForURL(/\/post\//); await pg.waitForTimeout(800);
// Viewing, like Instagram: the post card on top, with its text card.
const first = pg.locator('.f-card').first();
if ((await first.locator('.f-title').innerText()) !== 'Tomatoes spoil before sunset at our market.') fail('new post is not shown first');
if (!(await first.locator('.m-card').count())) fail('text card not shown');
const metoo = first.getByRole('button', { name: /^Me too/ });
const before = await metoo.getAttribute('aria-label');
await metoo.click(); await pg.waitForTimeout(300);
if ((await metoo.getAttribute('aria-pressed')) !== 'true' || (await metoo.getAttribute('aria-label')) === before) fail('me too did not count');
// The one Oasis button shows what it will send.
const oasis = pg.locator('.oa-btn.float');
if (!/new/.test(await oasis.getAttribute('aria-label'))) fail('Oasis button has no new messages');
await oasis.click(); await pg.waitForTimeout(300);
const row = pg.locator('.oa-row').first();
if (!(await row.innerText()).includes('WhatsApp')) fail('no WhatsApp preview');
await row.locator('summary').click();
if (!(await row.locator('.oa-text').innerText()).includes('Reply STOP to end.')) fail('no STOP line');
await pg.keyboard.press('Escape');
if ((await pg.locator('svg[viewBox="0 0 240 240"]').count()) < 1) fail('no Oasis logo');
console.log('PASS: capture -> caption -> feed card -> me too -> Oasis will send (STOP line)');

// Photo upload: picked photo is shrunk and shown in the feed.
await pg.goto(BASE + '/new');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDGgAQwBAD0PAwH7m2/9AAAAAElFTkSuQmCC', 'base64');
await pg.locator('input[type=file]').nth(1).setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: png });
await pg.waitForSelector('.k-photo');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.fill('.c-text', 'Bus to Huye is full every morning, we wait one hour.');
await pg.click('.c-post');
await pg.waitForURL(/\/post\//); await pg.waitForTimeout(600);
if (!(await pg.locator('.f-card').first().locator('img.m-img').count())) fail('photo not shown on the post');
console.log('PASS: photo upload -> post with photo');

// Accounts: a journalist joins, follows water, gets a story kit; an organization says "we're on it".
await pg.goto(BASE + '/join');
await pg.fill('input[aria-label="Your name"]', 'Aline');
await pg.getByRole('button', { name: /^Next/ }).click();
await pg.getByRole('button', { name: /Water/ }).click();
await pg.getByRole('button', { name: /^Done/ }).click();
await pg.waitForURL(/\/you/); await pg.waitForTimeout(400);
// One general account; journalist goes in the bio.
await pg.getByRole('button', { name: /Edit profile/ }).click();
await pg.fill('textarea', 'Health reporter');
await pg.getByRole('button', { name: 'Journalist' }).click();
await pg.locator('.pf-field input').nth(1).fill('Kigali Daily');
await pg.getByRole('button', { name: 'Save', exact: true }).click(); await pg.waitForTimeout(300);
if (!(await pg.locator('.y-roles').innerText()).includes('Journalist')) fail('role not in bio');
if (!(await pg.locator('.y-bio').innerText()).includes('Health reporter')) fail('bio missing');
await pg.goto(BASE + '/'); await pg.waitForTimeout(500);
await pg.getByRole('button', { name: 'Following' }).click(); await pg.waitForTimeout(300);
const fc = pg.locator('.f-card');
if (!(await fc.count())) fail('Following is empty');
await fc.first().getByRole('button', { name: 'Story kit' }).click(); await pg.waitForTimeout(300);
if (!(await pg.locator('.k-cite').innerText()).includes('as of')) fail('no citation');
await pg.keyboard.press('Escape');
await pg.evaluate(() => localStorage.setItem('echo:account', JSON.stringify({ id: 'a1', roles: ['organization'], name: 'Eric', org: 'Water NGO', topics: [], verified: true, createdAt: 1 })));
await pg.goto(BASE + '/post/seed-water'); await pg.waitForTimeout(500);
await pg.locator('.f-card').first().getByRole('button', { name: "We're on it" }).click(); await pg.waitForTimeout(300);
const on = await pg.locator('.f-card').first().locator('.f-on').innerText();
if (!on.includes('Water NGO is on it') || !on.includes('not verified')) fail('adoption not shown as unverified: ' + on);
console.log('PASS: general account -> journalist in bio -> following -> story kit; organization -> we are on it (not verified)');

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
