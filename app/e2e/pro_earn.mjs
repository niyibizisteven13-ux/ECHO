// Pro is earned, at phone size: the Professional dashboard shows the standard and the one next step; Become Pro
// stays off until every line is done; then Pro opens the tools, posts carry the name and "Pro", and the Pros
// section of the feed shows them. Needs a running app (see a11y.mjs).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto(BASE + '/');
const seed = (full) => pg.evaluate((full) => {
  localStorage.clear();
  localStorage.setItem('echo:contact', '{"kind":"skip"}');
  localStorage.setItem('echo:account', JSON.stringify({ id: 'a1', name: 'Aline Uwase', roles: [], topics: [], area: 'Huye', verified: false, createdAt: Date.now() - 40 * 86400000 }));
  const posts = Array.from({ length: full ? 10 : 6 }, (_, i) => ({ id: 'm' + i, at: Date.now() - i * 1000, title: 'Problem number ' + i + ' in Huye', category: 'transport', anon: true, origin: 'direct',
    evidence: { affected: i < 3 ? 7 : 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 } }));
  localStorage.setItem('echo:problems', JSON.stringify(posts));
  for (let i = 0; i < 3; i++) localStorage.setItem('echo:solve:m' + i, JSON.stringify({ done: true, pi: 0, plan: [] }));
  localStorage.setItem('echo:comments:seed-print', JSON.stringify(Array.from({ length: full ? 20 : 4 }, (_, i) => ({ id: 'c' + i, by: 'Aline Uwase', text: 'Answer ' + i, at: 1, mine: true }))));
}, full);

await seed(false);
await pg.goto(BASE + '/you'); await pg.waitForTimeout(700);
const row = pg.getByRole('link', { name: /Professional dashboard/ });
if (!(await row.innerText()).includes('% there')) fail('profile row does not show progress');
await row.click();
await pg.waitForURL(/\/pro$/);
await pg.getByRole('heading', { name: 'Pro is earned.' }).waitFor();
if (!(await pg.getByRole('button', { name: /Become Pro/ }).isDisabled())) fail('Become Pro allowed too early');
if (!(await pg.locator('.px-next').innerText()).includes('Answer 16 more questions.')) fail('next step wrong: ' + await pg.locator('.px-next').innerText());
if ((await pg.locator('.px-list li.ok').count()) !== 4) fail('done lines wrong: ' + await pg.locator('.px-list li.ok').count()); // proven, solved, days, trust

await seed(true);
await pg.reload(); await pg.waitForTimeout(700);
await pg.getByRole('button', { name: 'Become Pro' }).click();
await pg.getByText(/Pro since/).waitFor();
if (!(await pg.getByText('· practice').count())) fail('Pro not marked practice');
await pg.getByRole('link', { name: /Paid help/ }).waitFor();

// Posting as a Pro: the name shows, with "Pro".
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
await pg.getByRole('button', { name: 'Text', exact: true }).click();
await pg.getByLabel('Type the problem').fill('Market stalls in Huye have no shade at noon');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
const as = pg.getByRole('button', { name: /As Aline Uwase/ });
if ((await as.getAttribute('aria-pressed')) !== 'true') fail('Pro posts under the name by default');
await pg.getByRole('button', { name: 'Share', exact: true }).click();
await pg.waitForURL(/\/post\//);
const head = await pg.locator('.f-head').first().innerText();
if (!head.includes('Aline Uwase') || !head.includes('Pro')) fail('post header lacks name and Pro: ' + head);

// The Pros section of the feed.
await pg.goto(BASE + '/?feed=pros'); await pg.waitForTimeout(800);
if ((await pg.getByRole('button', { name: 'Pros' }).getAttribute('aria-pressed')) !== 'true') fail('Pros tab not open');
if (!(await pg.getByRole('heading', { name: 'Market stalls in Huye have no shade at noon' }).count())) fail('Pro post not in Pros');
if (await pg.getByRole('heading', { name: 'Problem number 1 in Huye' }).count()) fail('anonymous post in Pros');

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
console.log('PASS: Pro is earned -> standard + next step -> Become Pro (practice) -> posts as Pro -> Pros section');
