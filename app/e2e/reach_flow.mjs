// Bots reach out, never the person, and shortcuts:
// 1. Joining asks for a WhatsApp number or email; a wrong number is refused; there is no Skip.
// 2. Me too: Echo's bot plans one follow-up for that post (practice: nothing is sent).
// 3. Laptop: j moves to the next post, l says Me too on it, ? lists the shortcuts.
// 4. Phone: pulling a sheet down closes it.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/reach_flow.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };
const b = await chromium.launch();
const errs = [];

// 1. Join on a phone
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto(BASE + '/join'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  await pg.fill('input[aria-label="Your name"]', 'Eric');
  await pg.getByRole('button', { name: /^Next/ }).click();
  const box = pg.locator('input[aria-label="WhatsApp number or email"]');
  await box.waitFor();
  if (await pg.getByRole('button', { name: 'Skip' }).count()) fail('contact step can be skipped');
  if (!(await pg.getByRole('button', { name: /^Next/ }).isDisabled())) fail('Next works with nothing typed');
  await box.fill('12345');
  await pg.getByRole('button', { name: /^Next/ }).click();
  await pg.getByRole('alert').filter({ hasText: 'Rwanda number' }).waitFor();
  await box.fill('078 812 3456');
  await pg.getByRole('button', { name: /^Next/ }).click();
  await pg.getByRole('heading', { name: 'Follow' }).waitFor();
  await pg.getByRole('button', { name: /^Done/ }).click();
  await pg.waitForURL(/\/you/);
  const c = await pg.evaluate(() => JSON.parse(localStorage.getItem('echo:contact') || 'null'));
  if (c?.value !== '+250788123456' || c.kind !== 'whatsapp') fail('contact not saved: ' + JSON.stringify(c));
  console.log('PASS: join asks for WhatsApp or email, refuses a wrong number, no Skip');

  // 2. Me too -> the bot plans one follow-up, once
  await pg.goto(BASE + '/post/seed-print'); await pg.waitForTimeout(600);
  const me = pg.locator('.f-card').first().locator('[data-k="metoo"]');
  await me.click(); await pg.waitForTimeout(300); await me.click(); await pg.waitForTimeout(300); await me.click();
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem('echo:outbox') || '[]').some((m) => m.template === 'metoo_checkin'));
  const n = await pg.evaluate(() => JSON.parse(localStorage.getItem('echo:outbox') || '[]').filter((m) => m.template === 'metoo_checkin' && m.channel === 'inapp').length);
  if (n !== 1) fail('Me too follow-up planned ' + n + ' times');
  console.log('PASS: Me too -> Tornship bot plans one follow-up (practice)');

  // 4. Pull a sheet down to close it
  await pg.locator('.f-card').first().locator('[data-k="comments"]').click();
  const sh = pg.locator('.e-sh');
  await sh.waitFor();
  const r = await sh.boundingBox();
  const x = r.x + r.width / 2, y = r.y + 20;
  const cdp = await ctx.newCDPSession(pg);
  const touch = (type, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] });
  await touch('touchStart', y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', y + i * 25);
  await touch('touchEnd', y + 200);
  await pg.waitForTimeout(500);
  if (await pg.locator('.e-sh').count()) fail('sheet did not close on a pull down');
  console.log('PASS: pull a sheet down to close it');
  await ctx.close();
}

// 3. Laptop shortcuts
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto(BASE + '/'); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(800);
  await pg.keyboard.press('j'); await pg.waitForTimeout(700);
  await pg.keyboard.press('j'); await pg.waitForTimeout(700);
  const focused = await pg.evaluate(() => document.activeElement?.classList.contains('f-card') ? [...document.querySelectorAll('.f-card')].indexOf(document.activeElement) : -1);
  if (focused !== 1) fail('j did not move to the second post: ' + focused);
  await pg.keyboard.press('l'); await pg.waitForTimeout(300);
  if ((await pg.locator('.f-card').nth(1).locator('[data-k="metoo"]').getAttribute('aria-pressed')) !== 'true') fail('l did not say Me too on the post in view');
  await pg.keyboard.press('?');
  await pg.getByRole('dialog', { name: 'Keyboard shortcuts' }).waitFor();
  await pg.keyboard.press('Escape');
  await pg.keyboard.press('g'); await pg.keyboard.press('d');
  await pg.waitForURL(/\/discover/);
  await pg.keyboard.press('/'); await pg.waitForTimeout(300);
  if (!(await pg.evaluate(() => document.activeElement?.classList.contains('d-search')))) fail('/ did not focus search');
  console.log('PASS: laptop shortcuts j, l, ?, g d, /');
  await ctx.close();
}
await b.close();
if (errs.length) fail('page errors: ' + errs.join(' | '));
