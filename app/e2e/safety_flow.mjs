// Safety at phone size: report from the post's "..." menu -> hidden from my feed -> undo; "copied my idea" asks for
// my earlier post; scams and short links are stopped before posting and in comments; pitches show Echo's dated
// record; community rules open. Needs a running app (see a11y.mjs).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto(BASE + '/');
await pg.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('echo:contact', '{"kind":"skip"}');
  const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
  localStorage.setItem('echo:problems', JSON.stringify([
    { id: 's-copy', at: Date.now() - 1000, title: 'Solar dryer for mangoes at the market', area: 'Rubavu', category: 'food', anon: true, origin: 'direct', evidence: ev,
      pitch: { ask: 0, uses: [], needs: ['skills'] } },
    { id: 's-mine', at: Date.now() - 5 * 86400000, title: 'My solar dryer idea for mango sellers', area: 'Huye', category: 'food', anon: true, origin: 'direct', evidence: ev },
  ]));
});
await pg.goto(BASE + '/post/s-copy'); await pg.waitForTimeout(800);
const card = pg.locator('.pd-one article');
if (!(await card.locator('.f-record').innerText()).includes('Tornship keeps this date')) fail('pitch has no dated record');

// Copied my idea -> pick my older post.
await card.getByRole('button', { name: 'More', exact: true }).click();
await pg.getByRole('dialog', { name: 'Ways to act' }).getByRole('button', { name: /^Report post/ }).click();
const sh = pg.getByRole('dialog', { name: 'Report' });
await sh.getByRole('button', { name: /Copied my idea/ }).click();
const pick = pg.getByRole('dialog', { name: 'Which post was yours?' });
await pick.getByRole('button', { name: /My solar dryer idea/ }).click();
await pg.getByRole('dialog', { name: 'Thanks for telling us' }).waitFor();
await pg.keyboard.press('Escape');
await pg.goto(BASE + '/'); await pg.waitForTimeout(800);
if (await pg.getByRole('heading', { name: 'Solar dryer for mangoes at the market' }).count()) fail('reported post still in my feed');

// Undo from a fresh report on the other post.
const mine = pg.locator('article', { hasText: 'My solar dryer idea' }).first();
await mine.getByRole('button', { name: 'More', exact: true }).click();
await pg.getByRole('dialog', { name: 'Ways to act' }).getByRole('button', { name: /^Report post/ }).click();
await pg.getByRole('dialog', { name: 'Report' }).getByRole('button', { name: /^Spam/ }).click();
await pg.getByRole('dialog', { name: 'Thanks for telling us' }).getByRole('button', { name: 'Undo' }).click();
await pg.waitForTimeout(300);
if (!(await pg.getByRole('heading', { name: 'My solar dryer idea for mango sellers' }).count())) fail('undo did not bring the post back');

// Scam stopped before posting.
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
await pg.getByRole('button', { name: 'Text', exact: true }).click();
await pg.getByLabel('Type the problem').fill('Double your money: send me the money first');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
await pg.getByRole('button', { name: 'Share', exact: true }).click();
if (!(await pg.locator('.c-err').innerText()).includes('scam')) fail('scam not stopped');

// Short link stopped in comments.
await pg.goto(BASE + '/post/s-mine'); await pg.waitForTimeout(800);
await pg.locator('.pd-one article').getByRole('button', { name: /^Comments/ }).click();
const cm = pg.getByRole('dialog', { name: 'Comments' });
await cm.getByLabel('Add a comment').fill('Look here bit.ly/x1');
await cm.getByRole('button', { name: 'Post comment' }).click();
if (!(await cm.getByRole('alert').innerText()).includes('Short links')) fail('short link not stopped');

await pg.goto(BASE + '/rules'); await pg.waitForTimeout(500);
if ((await pg.locator('.rl li').count()) < 8) fail('rules missing');

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
console.log('PASS: report -> hidden for me -> undo; copied my idea -> my earlier post; scam and short link stopped; dated record; rules');
