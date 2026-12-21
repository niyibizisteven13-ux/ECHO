// Profile, settings and policies:
// 1. Edit profile: add a picture and a cover; both show on You after Save, and Cancel keeps nothing.
// 2. Settings is a page: rows open Terms and Privacy (dated), Download my data gives a JSON file.
// 3. Pro: each unfinished line has a one-tap way to do it.
// 4. Admin without the database explains what to connect.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/account_flow.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
const png = await pg.screenshot();

await pg.goto(BASE + '/join'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
await pg.fill('input[aria-label="Your name"]', 'Steven');
await pg.getByRole('button', { name: /^Next/ }).click();
await pg.fill('input[aria-label="WhatsApp number or email"]', 'steven@example.com');
await pg.getByRole('button', { name: /^Next/ }).click();
await pg.getByRole('button', { name: /^Done/ }).click();
await pg.waitForURL(/\/you/); await pg.waitForTimeout(300);

// Cancel keeps nothing
await pg.getByRole('button', { name: 'Edit profile' }).click();
await pg.locator('.pf-pic-btn input').first().setInputFiles({ name: 'c.png', mimeType: 'image/png', buffer: png });
await pg.locator('.pf-cover img').waitFor();
await pg.getByRole('button', { name: 'Cancel' }).click();
if (await pg.locator('.y-cover img').count()) fail('cover saved after Cancel');
// Save keeps both
await pg.getByRole('button', { name: 'Edit profile' }).click();
await pg.locator('.pf-pic-btn input').first().setInputFiles({ name: 'c.png', mimeType: 'image/png', buffer: png });
await pg.locator('.pf-pic-row input').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: png });
await pg.locator('.pf-av img').waitFor();
await pg.getByRole('button', { name: 'Save', exact: true }).click();
await pg.locator('.y-cover img').waitFor();
await pg.locator('.y-head .y-av img').waitFor();
const size = await pg.evaluate(() => { const i = new Image(); i.src = localStorage.getItem('echo:img:me:banner'); return new Promise((ok) => { i.onload = () => ok([i.naturalWidth, i.naturalHeight]); }); });
if (size[0] !== 1500 || size[1] !== 500) fail('cover not 1500x500: ' + size);
console.log('PASS: edit profile -> picture and cover (3:1, redrawn), Cancel keeps nothing');

await pg.getByRole('link', { name: 'Settings and privacy' }).click();
await pg.waitForURL(/\/settings/);
await pg.getByText('Reach me').waitFor();
const dl = pg.waitForEvent('download');
await pg.getByRole('button', { name: /Download my data/ }).click();
const file = await dl;
if (file.suggestedFilename() !== 'echo-my-data.json') fail('download name ' + file.suggestedFilename());
await pg.getByRole('link', { name: /Terms/ }).click();
await pg.waitForURL(/\/terms/);
await pg.getByText(/Version of \d+ \w+ 2026/).waitFor();
await pg.getByRole('heading', { name: 'Investing' }).waitFor();
await pg.goto(BASE + '/privacy');
await pg.getByRole('heading', { name: 'Your rights' }).waitFor();
console.log('PASS: settings page -> download my data -> terms and privacy (dated)');

await pg.goto(BASE + '/pro');
await pg.getByRole('link', { name: /^Post, 0 of 10/ }).click();
await pg.waitForURL(/\/new/);
console.log('PASS: Pro standard lines open the action that moves them');

await pg.goto(BASE + '/admin');
await pg.getByRole('heading', { name: 'Connect the database' }).waitFor();
console.log('PASS: admin without the database says what to connect');
await b.close();
if (errs.length) fail('page errors: ' + errs.join(' | '));
