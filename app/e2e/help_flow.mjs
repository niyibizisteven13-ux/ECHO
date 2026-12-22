// Paid help at phone size: Solve -> Pay a helper -> pick a verified helper -> ask -> get replies -> pay (practice)
// -> work done -> confirm; chat blocks numbers; helper desk sets a price; contributors.<domain> opens the desk.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/help_flow.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
const h2 = () => pg.locator('.h-state .n-title').innerText();
const outbox = () => pg.evaluate(() => JSON.parse(localStorage.getItem('echo:outbox') || '[]').map((m) => m.template));

// Solver side, with a sample helper who answers by themselves.
await pg.goto(BASE + '/post/seed-print');
await pg.evaluate(() => localStorage.clear());
await pg.reload(); await pg.waitForTimeout(800);
await pg.locator('.f-card').first().getByRole('button', { name: 'Start' }).click();
// Solve opens with Oasis's analysis once; Begin goes to the step with help under it.
await pg.getByRole('button', { name: 'Begin' }).click();
await pg.getByRole('button', { name: /Pay a helper/ }).click();
await pg.waitForURL(/\/help\/ask\//); await pg.waitForTimeout(500);
const aline = pg.getByRole('button', { name: /^Aline M\./ });
if (!(await aline.getByRole('img', { name: 'Verified' }).count())) fail('verified badge missing on helper');
await aline.click();
await pg.getByRole('heading', { name: 'Your ask' }).waitFor();
await pg.getByLabel('Your ask').fill('Find me 2 printers near Huye that print for less than RWF 100 a page');
await pg.getByRole('button', { name: 'Send' }).click();
await pg.getByRole('heading', { name: 'Get replies' }).waitFor();
await pg.getByLabel('WhatsApp number or email').fill('Aline@Mail.com');
await pg.getByRole('button', { name: 'Save' }).click();
await pg.waitForURL(/\/help\/h-/); await pg.waitForTimeout(500);
if ((await h2()) !== 'Pay RWF 5,000') fail('sample helper price not shown: ' + await h2());
if (!(await pg.getByText('Practice: no money moves yet.').count())) fail('practice note missing');
await pg.getByText('How it splits').click();
if (!(await pg.locator('.h-split').innerText()).includes('RWF 4,500')) fail('split wrong');
// Chat: the bot passes messages, so numbers are refused.
await pg.getByLabel('Message').fill('call me on 078 123 4567');
await pg.getByRole('button', { name: 'Send', exact: true }).click();
if (!(await pg.locator('.n-err').innerText()).includes('No phone numbers')) fail('phone number not blocked in chat');
await pg.getByLabel('Message').fill('Which day can you start?');
await pg.getByRole('button', { name: 'Send', exact: true }).click();
await pg.locator('.h-msg.me', { hasText: 'Which day can you start?' }).waitFor();
await pg.getByRole('button', { name: 'Pay RWF 5,000' }).click();
await pg.waitForTimeout(300);
if ((await h2()) !== 'Work done?') fail('after pay expected Work done?, got ' + await h2());
await pg.getByRole('button', { name: 'Confirm' }).click();
await pg.waitForTimeout(300);
if ((await h2()) !== 'Done') fail('not done');
const sent = await outbox();
for (const t of ['help_asked', 'help_priced', 'help_relay', 'help_paid', 'help_delivered', 'help_payout']) if (!sent.includes(t)) fail('bot did not plan ' + t);
console.log('PASS: Solve -> Pay a helper (verified) -> ask -> replies by email -> pay (practice) -> done -> confirm; bot planned every message; chat blocks numbers');

// Helper side: join as helper, get a request, set a price.
await pg.goto(BASE + '/contributors'); await pg.waitForTimeout(500);
await pg.getByLabel('Your name').fill('Kamali B');
await pg.getByRole('button', { name: /Next/ }).click();
await pg.getByLabel('Where').fill('Huye');
await pg.getByRole('button', { name: /Next/ }).click();
await pg.getByRole('button', { name: 'Code' }).click();
await pg.getByRole('button', { name: /Join/ }).click();
await pg.waitForURL(/\/contributors\/desk/); await pg.waitForTimeout(400);
if (!(await pg.getByText('No requests yet').count())) fail('empty desk not shown');
await pg.goto(BASE + '/help/ask/seed-print'); await pg.waitForTimeout(500);
await pg.getByRole('button', { name: /^Kamali B/ }).click();
await pg.getByRole('button', { name: 'Send' }).click();
await pg.waitForURL(/\/help\/h-/);
await pg.goto(BASE + '/contributors/desk'); await pg.waitForTimeout(500);
await pg.getByRole('link', { name: /Set price/ }).click();
await pg.waitForURL(/\/help\/h-/); await pg.waitForTimeout(300);
if ((await h2()) !== 'Set your price') fail('helper does not see Set your price');
await pg.getByLabel('Price in RWF').fill('300');
await pg.getByRole('button', { name: 'Send price' }).click();
if (!(await pg.locator('.n-err').innerText()).includes('At least')) fail('too-low price not refused');
await pg.getByLabel('Price in RWF').fill('8000');
if (!(await pg.getByText('You get RWF 7,200').count())) fail('helper share not shown');
await pg.getByRole('button', { name: 'Send price' }).click();
await pg.waitForTimeout(300);
if ((await h2()) !== 'Waiting for payment') fail('price not sent');
console.log('PASS: join as helper -> desk -> request -> price checked -> price sent (helper gets 90%)');

// contributors.<domain> opens the helper desk.
const html = await new Promise((ok, no) => {
  const u = new URL(BASE);
  http.get({ host: u.hostname, port: u.port, path: '/', headers: { host: 'contributors.echo.local' } }, (res) => { let d = ''; res.on('data', (c) => (d += c)); res.on('end', () => ok(d)); }).on('error', no);
});
if (!html.includes('Helper desk')) fail('contributors subdomain does not open the helper desk');
console.log('PASS: contributors.<domain> -> helper desk');

if (errs.length) fail(errs.join('\n'));
await b.close();
