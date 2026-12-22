// Browser test at phone size: post like Instagram (select, edit, share; back and drafts), see it like Instagram, check what Oasis will send, then solve one tap at a time.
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
// Select, like Instagram: text card first, then the share screen.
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
// Ask Oasis, like Claude: one box, send arrow, an answer with the AI note (rules answer in mock mode).
await pg.getByLabel('Ask Oasis', { exact: true }).fill('How much should I charge for printing?');
await pg.getByRole('button', { name: 'Send', exact: true }).click();
await pg.locator('.oc-turn.oasis').waitFor();
if (!(await pg.locator('.oc-hint').innerText()).includes('can be wrong')) fail('no AI note under the composer');
if (await pg.locator('.oc-turn.oasis small').count()) fail('AI note repeated under an answer');
if (await pg.locator('.oc-chip, [data-sample]').count()) fail('sample prompts shown');
await pg.keyboard.press('Escape');
if ((await pg.locator('svg[viewBox="0 0 240 240"]').count()) < 1) fail('no Oasis logo');
// Drag the Oasis button to the left: it snaps there and stays after a reload.
const fab = await pg.locator('.oa-fab').boundingBox();
await pg.mouse.move(fab.x + 30, fab.y + 30); await pg.mouse.down();
await pg.mouse.move(120, 400, { steps: 8 }); await pg.mouse.move(40, 420, { steps: 4 }); await pg.mouse.up();
await pg.reload(); await pg.waitForTimeout(600);
const after = await pg.locator('.oa-fab').boundingBox();
if (after.x > 100) fail('Oasis button did not stay on the left');
if (await pg.locator('.e-ov').count()) fail('dragging opened Oasis');
console.log('PASS: select -> share -> feed card -> me too -> Oasis will send (STOP line) -> ask Oasis -> drag Oasis button');

// Photo, like Instagram: pick from the gallery, edit (filter, crop), back keeps the edits, share.
await pg.goto(BASE + '/new');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDGgAQwBAD0PAwH7m2/9AAAAAElFTkSuQmCC', 'base64');
await pg.locator('input[type=file]').nth(1).setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: png });
await pg.waitForSelector('.k-photo');
if ((await pg.getByRole('button', { name: 'Photo 1' }).getAttribute('aria-pressed')) !== 'true') fail('picked photo not selected in the grid');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.getByRole('heading', { name: 'Edit' }).waitFor();
await pg.getByRole('button', { name: 'Mono' }).click();
if (!(await pg.locator('.pe-canvas').getAttribute('style')).includes('saturate(0)')) fail('filter not shown on the photo');
await pg.getByRole('button', { name: 'Crop' }).click();
await pg.getByRole('button', { name: 'Portrait' }).click();
await pg.getByRole('button', { name: 'Next' }).click();
await pg.getByRole('button', { name: 'Back', exact: true }).click();
await pg.getByRole('heading', { name: 'Edit' }).waitFor();
await pg.getByRole('button', { name: 'Filter' }).click();
if ((await pg.getByRole('button', { name: 'Mono' }).getAttribute('aria-pressed')) !== 'true') fail('back lost the filter');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.fill('.c-text', 'Bus to Huye is full every morning, we wait one hour.');
// Leave and come back: the draft is still there.
await pg.waitForTimeout(300);
await pg.goto(BASE + '/');
await pg.goto(BASE + '/new');
await pg.getByRole('dialog', { name: 'Continue your draft?' }).waitFor();
await pg.getByRole('button', { name: 'Continue' }).click();
if ((await pg.locator('.c-text').inputValue()) !== 'Bus to Huye is full every morning, we wait one hour.') fail('draft lost the caption');
// The phone's back button goes one step back.
await pg.goBack();
await pg.getByRole('heading', { name: 'Edit' }).waitFor();
await pg.goForward();
await pg.locator('.c-text').waitFor();
await pg.getByRole('button', { name: /^Topic: Transport/ }).click();
await pg.getByRole('button', { name: 'Water', exact: true }).click();
if (!(await pg.getByRole('button', { name: /Topic: Water/ }).count())) fail('topic not changed');
await pg.waitForSelector('.c-thumb img');
await pg.click('.c-post');
await pg.waitForURL(/\/post\//); await pg.waitForTimeout(600);
if (!(await pg.locator('.f-card').first().locator('img.m-img').count())) fail('photo not shown on the post');
const left = await pg.evaluate(() => localStorage.getItem('echo:draft:post'));
if (left) fail('draft not removed after sharing');
console.log('PASS: gallery -> filter + crop -> back keeps edits -> draft survives leaving -> phone back -> topic -> share');

// Accounts: a journalist joins, follows water, gets a story kit; an organization says "we're on it".
await pg.goto(BASE + '/join');
await pg.fill('input[aria-label="Your name"]', 'Aline');
await pg.getByRole('button', { name: /^Next/ }).click();
// A number or email is asked once; it was already given when posting, or is given here.
if (await pg.locator('input[aria-label="WhatsApp number or email"]').count()) {
  await pg.fill('input[aria-label="WhatsApp number or email"]', 'aline@example.com');
  await pg.getByRole('button', { name: /^Next/ }).click();
}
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
// First Oasis's analysis of the post, then Begin.
if ((await title()) !== 'Oasis analysis') fail('Solve did not open with Oasis analysis: ' + (await title()));
await pg.getByRole('button', { name: 'Begin' }).click(); await pg.waitForTimeout(400);
const tap = async (name) => { await pg.getByRole('button', { name: new RegExp('^' + name) }).click(); await pg.waitForTimeout(350); };

if ((await title()) !== 'Send to 5 people') fail('Oasis did not plan and accept by itself: ' + (await title()));
if (!(await pg.locator('a.o1act[href^="https://wa.me/"]').count())) fail('no WhatsApp button');
await tap('Yes'); await tap('No');
// Skip the taps: tell Oasis in words. It counts and moves on by itself.
await pg.getByLabel('Tell Oasis what happened').fill('2 said yes');
await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
if ((await title()) !== 'Make 1 sale') fail('3 yes did not move on to Sell: ' + (await title()));
// Build is not a step any more: Build in Claude / ChatGPT sit in the ticks and build only through the Echo connector.
if (!(await pg.locator('a.o1tick[href^="https://claude.ai/new?q=Use%20the%20Tornship%20connector"]').count())) fail('no Build in Claude');
if (!(await pg.locator('a.o1tick[href^="https://chatgpt.com/?q=Use%20the%20Tornship%20connector"]').count())) fail('no Build in ChatGPT');
{
  const r = await fetch(BASE + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
  const j = await r.json();
  if (j.result?.tools?.[0]?.name !== 'echo_build') fail('Tornship connector has no echo_build');
}
await tap('Sold');
if ((await title()) !== 'Bring 1 more each') fail('sale did not move on');
await tap('Done');
if ((await title()) !== 'All done') fail('not done');
if (errs.length) fail(errs.join('\n'));
console.log('PASS: Solve in one go: plan by Oasis -> send -> yes taps + "2 said yes" in words -> sale (Build in Claude / ChatGPT via the Tornship connector) -> grow -> done');
await b.close();
