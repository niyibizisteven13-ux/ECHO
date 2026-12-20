// Oasis as an agent, at phone size: it reads Echo, offers changes as buttons, and a change happens only on a tap.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/oasis_agent.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const SHOTS = process.env.SHOTS;
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1 });
const errs = []; pg.on('pageerror', (e) => errs.push(pg.url() + ' ' + String(e).slice(0, 80)));
const me = (id) => pg.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), 'echo:me:' + id);
const open = async () => { await pg.locator('.oa-fab button').click(); await pg.getByLabel('Ask Oasis').waitFor(); };
const ask = async (q) => {
  const n = await pg.locator('.oc-turn.oasis').count();
  await pg.getByLabel('Ask Oasis').fill(q); await pg.keyboard.press('Enter');
  await pg.locator('.oc-turn.oasis').nth(n).waitFor({ timeout: 15000 });
  return pg.locator('.oc-turn.oasis').nth(n);
};

await pg.goto(BASE + '/');
await pg.evaluate(() => localStorage.clear());
await pg.reload(); await pg.waitForTimeout(800);

// 1. Find posts: an answer, a tick for what Oasis did, an Open button and a source.
await open();
let t = await ask('Find posts about clean water');
if (!/clean water/i.test(await t.innerText())) fail('no water post found');
if (!(await t.locator('.oc-did li').count())) fail('no tick for what Oasis did');
if (!(await t.getByRole('button', { name: 'No clean water' }).count())) fail('no Open post button');
if (!(await t.locator('.oc-src a[href="/post/seed-water"]').count())) fail('no source link');

// 2. Me too: nothing changes until the tap.
t = await ask('Me too on the clean water problem');
if ((await me('seed-water')).experienced) fail('Oasis changed data before a tap');
await t.getByRole('button', { name: 'Me too' }).click();
if (!(await me('seed-water')).experienced) fail('Me too tap did not save');
if (SHOTS) await pg.screenshot({ path: SHOTS + '/1-oasis-agent.png' });

// 3. Money and messages: practice mode, no pay button.
t = await ask('Send money by mobile money to them');
if (!/practice mode/i.test(await t.innerText())) fail('no practice mode answer');

// 4. Draft a post: opens Post at Share with Oasis's words.
t = await ask('Help me post about mothers in Huye who wait hours at the clinic');
await t.getByRole('button', { name: 'Open draft' }).click();
await pg.waitForURL(/\/new\?step=share/);
await pg.waitForTimeout(600);
if (!(await pg.content()).includes('Mothers in Huye who wait hours at the clinic')) fail('draft text not in Post');
if (SHOTS) await pg.screenshot({ path: SHOTS + '/2-draft-in-post.png' });
console.log('PASS: Oasis agent finds posts (ticks, sources) -> Me too only after a tap -> money refused (practice) -> drafts a post into Post');

// 5. Solve path by plain words: "3 said yes" becomes one Add to project tap.
await pg.goto(BASE + '/post/seed-print'); await pg.waitForTimeout(600);
await pg.evaluate(() => {
  localStorage.setItem('echo:solve:seed-print', JSON.stringify({ plan: ['test', 'build', 'sell', 'grow'], pi: 0, ph: {}, metoo: 1, talks: [], yes10: 0, tried: 0, needs: [], venture: { name: 'CampusPrint', price: 500, cost: 200, goal: 0 }, sales: [], expenses: [], improvements: [], done: false }));
});
await pg.reload(); await pg.waitForTimeout(600);
await open();
t = await ask('3 said yes and 1 said no');
await t.getByRole('button', { name: 'Add to project' }).click();
const talks = await pg.evaluate(() => JSON.parse(localStorage.getItem('echo:solve:seed-print')).talks);
if (talks.filter((x) => x === 'yes').length !== 3 || talks.length !== 4) fail('answers not added: ' + JSON.stringify(talks));
if (SHOTS) await pg.screenshot({ path: SHOTS + '/3-solve-by-words.png' });
console.log('PASS: "3 said yes and 1 said no" -> Add to project -> counted in Solve');

if (errs.length) fail('page errors: ' + errs.join('; '));
await b.close();
