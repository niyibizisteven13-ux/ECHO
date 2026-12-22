// Every kind of post, for everyone, at phone size:
// 1. A photo collection (3 photos picked at once) -> swipe in the feed, each whole, never cropped.
// 2. A YouTube link -> YouTube's own player in /new, title from YouTube, then in the feed.
// 3. A PDF link -> a document card that opens the whole file.
// 4. An article -> cover in the feed, "Read all" opens it in place; the post page shows it in full.
// 5. Comments open in a sheet over the post (like TikTok); a phone number is refused.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/posts_flow.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.route(/^https:\/\/[^/]*(youtube|ytimg|tiktok|instagram|facebook|twitter|threads)/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>player</body></html>' }));
await pg.route(/\/api\/embed/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ title: 'Solar dryer for mangoes at Rubavu market', author: 'Rubavu Farmers', ratio: 9 / 16 }) }));

await pg.goto(BASE + '/');
await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('echo:contact', JSON.stringify({ kind: 'skip', at: 1 })); });

// Three photos, made in the browser at different shapes (tall, wide, square).
const png = async (w, h, c) => pg.evaluate(([w, h, c]) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, w, h); return k.toDataURL('image/png').split(',')[1]; }, [w, h, c]);
const files = [[600, 900, '#c33'], [900, 500, '#3c3'], [600, 600, '#33c']];
const bufs = [];
for (const [w, h, c] of files) bufs.push({ name: `p${w}x${h}.png`, mimeType: 'image/png', buffer: Buffer.from(await png(w, h, c), 'base64') });

// 1. Collection
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
await pg.locator('input[type=file][multiple]').setInputFiles(bufs);
await pg.locator('.pe-count').waitFor({ timeout: 8000 });
if (!(await pg.locator('.pe-count').innerText()).includes('3')) fail('collection of 3 not shown');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
await pg.getByLabel('Write a caption').fill('Three stalls at Nyabugogo with no shade at noon');
// What the poster wants, people to tag and a document that explains it.
await pg.getByRole('button', { name: 'Report', exact: true }).click();
if ((await pg.getByRole('button', { name: 'Report', exact: true }).getAttribute('aria-pressed')) !== 'true') fail('goal not chosen');
await pg.getByLabel('Tag people').fill('@Nyabugogo_Market 0788123456');
if (!(await pg.getByText('“0788123456” is not a name').count())) fail('a phone number passed as a tag');
await pg.getByLabel('Tag people').fill('@Nyabugogo_Market');
await pg.getByLabel('Add a document link').fill('https://example.org/shade-plan.pdf');
await pg.getByRole('button', { name: 'Add', exact: true }).click();
if ((await pg.locator('.c-doclist li').count()) !== 1) fail('document not attached');
await pg.waitForTimeout(400);
await pg.getByRole('button', { name: 'Share', exact: true }).click();
await pg.waitForURL(/\/post\//);
{
  const card = pg.locator('.f-card').first();
  if ((await card.locator('.f-solve').innerText()).trim() !== 'Report') fail('poster chose Report but the card says ' + (await card.locator('.f-solve').innerText()));
  if (!(await card.locator('.f-tags').innerText()).includes('@Nyabugogo_Market')) fail('tag not shown on the post');
  if ((await card.locator('.f-docs a').getAttribute('href')) !== 'https://example.org/shade-plan.pdf') fail('document not on the post');
}
const goalPost = pg.url().split('/post/')[1];
const cr = pg.locator('.cr').first();
await cr.waitFor();
if ((await pg.locator('.cr-slide').count()) !== 3) fail('carousel does not have 3 photos');
const fit = await pg.locator('.cr-slide img').first().evaluate((i) => getComputedStyle(i).objectFit);
if (fit !== 'contain') fail('collection photos are cropped: ' + fit);
const crb = await cr.boundingBox();
if (Math.abs(crb.width / crb.height - 0.8) > 0.03) fail('frame is not 4:5 for a tall first photo: ' + crb.width / crb.height);
await pg.locator('.cr-track').evaluate((t) => t.scrollTo({ left: t.clientWidth }));
await pg.waitForTimeout(500);
if (!(await pg.locator('.cr-n').innerText()).startsWith('2/')) fail('swipe did not move to photo 2');

// 2. YouTube link
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
if (await pg.getByText('Continue your draft?').count()) await pg.getByRole('button', { name: 'Start new' }).click();
await pg.getByRole('button', { name: 'Link', exact: true }).click();
await pg.getByLabel('Paste a link').fill('https://evil.example/watch?v=abc');
if (!(await pg.getByText(/Use one public video or post link/).count())) fail('bad link not explained');
if (!(await pg.getByRole('button', { name: 'Next' }).isDisabled())) fail('Next allowed for a bad link');
await pg.getByLabel('Paste a link').fill('https://youtube.com/shorts/abcDEF12345');
await pg.locator('.pe-prev iframe').waitFor();
await pg.waitForTimeout(500);
if ((await pg.getByLabel('Title').inputValue()) !== 'Solar dryer for mangoes at Rubavu market') fail('title not filled from YouTube');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
await pg.getByRole('button', { name: 'Share', exact: true }).click();
await pg.waitForURL(/\/post\//);
const yt = await pg.locator('.f-media iframe').first().getAttribute('src');
if (!yt?.startsWith('https://www.youtube-nocookie.com/embed/abcDEF12345')) fail('feed is not YouTube\'s player: ' + yt);
// Oasis read the video on the server the moment it was shared, and the Solve plan is ready before Solve is opened.
const vr = pg.locator('section.vr');
await vr.waitFor({ timeout: 15000 });
await vr.locator('.vr-head').click();
if (!(await vr.getByText(/Oasis did not watch the video\. Oasis is AI and can be wrong\./).count())) fail('video read does not say its limits');
const postId = pg.url().split('/post/')[1];
const solved = await pg.evaluate((id) => JSON.parse(localStorage.getItem('echo:solve:' + id) || 'null'), postId);
if (!solved?.kit || !(solved.pi >= 1)) fail('Solve plan was not made at posting');
// The reading lives on the server: another phone (local copy gone) gets it from there.
const stored = await pg.evaluate(async () => (await fetch('/api/oasis/video?url=' + encodeURIComponent('https://www.youtube.com/shorts/abcDEF12345'))).status);
const body = await pg.evaluate(async () => (await fetch('/api/oasis/video?url=' + encodeURIComponent('https://youtu.be/abcDEF12345'))).json());
if (stored !== 200 || !body.read?.summary) fail('video reading not kept on the server: ' + stored);
await pg.evaluate((id) => localStorage.removeItem('echo:read:' + id), postId);
await pg.reload();
await pg.locator('section.vr').waitFor({ timeout: 15000 });

// 3. Document link
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
if (await pg.getByText('Continue your draft?').count()) await pg.getByRole('button', { name: 'Start new' }).click();
await pg.getByRole('button', { name: 'Link', exact: true }).click();
await pg.getByLabel('Paste a link').fill('https://example.org/files/district-water-report.pdf');
await pg.locator('.pe-prev .dc').waitFor();
await pg.getByLabel('Title').fill('District water report for Huye 2026');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
await pg.getByRole('button', { name: 'Share', exact: true }).click();
await pg.waitForURL(/\/post\//);
const open = pg.getByRole('link', { name: 'Open document' }).first();
if ((await open.getAttribute('href')) !== 'https://example.org/files/district-water-report.pdf') fail('document link wrong');
if (!(await pg.locator('.dc small').first().innerText()).includes('PDF')) fail('document type not shown');

// 4. Article
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
if (await pg.getByText('Continue your draft?').count()) await pg.getByRole('button', { name: 'Start new' }).click();
await pg.getByRole('button', { name: 'Article', exact: true }).click();
await pg.getByLabel('Title').fill('Why bus queues in Huye are so long');
const long = 'Every morning the queue at the Huye bus park starts before six and people wait an hour.\n\n## What we counted\n- 40 people at 6:30\n- 2 buses by 7:00\n\n## What could fix it\nA shared list of moto riders who leave at fixed times, paid per seat. '.repeat(3) + '\n\nLast line of the article.';
await pg.getByLabel('Write your article').fill(long);
if (!(await pg.locator('#pe-art-hint').innerText()).includes('min read')) fail('no reading time');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
// "+": the poster's own choice. A number is refused; one or two words go on the button.
await pg.getByRole('button', { name: 'Add your own choice' }).click();
await pg.getByLabel('Add your own choice').last().fill('Call 0788');
await pg.getByRole('button', { name: 'Share', exact: true }).click();
await pg.waitForTimeout(300);
if (!(await pg.getByText('Your own choice: one or two words, letters only.').count())) fail('own choice with a number was not refused: ' + (await pg.locator('.c-err').allInnerTexts()) + ' url ' + pg.url());
await pg.getByLabel('Add your own choice').last().fill('Volunteer');
await pg.getByRole('button', { name: 'Share', exact: true }).click();
await pg.waitForURL(/\/post\//);
if ((await pg.locator('.f-card').first().locator('.f-solve').innerText()).trim() !== 'Volunteer') fail('own choice not on the button');
// The post page shows the whole article, nothing cut.
await pg.locator('.ac').first().waitFor();
if (!(await pg.getByText('Last line of the article.').count())) fail('article cut on the post page');
if ((await pg.locator('.ab h3').count()) < 2) fail('headings not shown');
// In the feed it opens in place.
await pg.goto(BASE + '/'); await pg.waitForTimeout(800);
const art = pg.locator('article', { has: pg.locator('.ac') }).first();
await art.getByRole('button', { name: 'Read all' }).click();
if (!(await art.getByText('Last line of the article.').count())) fail('Read all did not open the article');

// 5. Comments sheet, without leaving the feed.
const url = pg.url();
await art.getByRole('button', { name: /^Comments/ }).click();
const sheet = pg.getByRole('dialog', { name: 'Comments' });
await sheet.waitFor();
await sheet.getByLabel('Add a comment').fill('Call me 0788 123 456');
await sheet.getByRole('button', { name: 'Post comment' }).click();
if (!(await sheet.getByRole('alert').innerText()).includes('phone numbers')) fail('phone number not refused in comments');
await sheet.getByLabel('Add a comment').fill('Same at Rubavu, the 7:00 bus is always full.');
await sheet.getByRole('button', { name: 'Post comment' }).click();
await sheet.getByText('Same at Rubavu').waitFor();
if (pg.url() !== url) fail('comments left the feed');
await pg.keyboard.press('Escape');
if (!(await art.getByRole('button', { name: 'Comments, 1' }).count())) fail('comment count not shown');

// Solve opens with what Oasis read: verdict, the poster's goal, the plan, documents and tags. Begin goes to the first step.
await pg.goto(BASE + '/solve/' + goalPost); await pg.waitForTimeout(800);
if ((await pg.locator('h1').innerText()) !== 'Oasis analysis') fail('Solve did not open with the analysis');
await pg.locator('.pr .oi-list li').first().waitFor({ timeout: 15000 });
if (!(await pg.locator('.pr-wants').innerText()).includes('Report')) fail('analysis does not say what the poster wants');
if ((await pg.locator('.pr-docs a').count()) !== 1 || !(await pg.locator('.pr-tags').innerText()).includes('@Nyabugogo_Market')) fail('analysis misses the documents or tags');
if (!(await pg.getByText(/Oasis can be wrong\./).count())) fail('analysis does not say it can be wrong');
await pg.getByRole('button', { name: 'Begin' }).click(); await pg.waitForTimeout(400);
if ((await pg.locator('h1').innerText()) === 'Oasis analysis') fail('Begin did not start Solve');
await pg.reload(); await pg.waitForTimeout(800);
if ((await pg.locator('h1').innerText()) === 'Oasis analysis') fail('analysis showed twice');
await pg.getByRole('button', { name: /^Plan/ }).click(); await pg.waitForTimeout(300);
if ((await pg.locator('h1').innerText()) !== 'Oasis analysis') fail('Plan tick does not reopen the analysis');
await pg.getByRole('button', { name: 'Close' }).last().click(); await pg.waitForTimeout(300);
console.log('PASS: goal, tags and a document at posting; Solve opens with Oasis analysis once');
await pg.goto(BASE + '/'); await pg.waitForTimeout(800);

// No sideways scroll anywhere on the feed with these posts.
for (const w of [320, 768, 1280, 1920]) {
  await pg.setViewportSize({ width: w, height: 900 });
  await pg.waitForTimeout(300);
  const over = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 1) fail(`sideways scroll at ${w}px: ${over}`);
}

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
console.log('PASS posts_flow');
