// Contributor pro dashboard at phone size: only contributors post; paste a YouTube link -> preview in YouTube's
// own player -> share -> the post is in the feed with the player and "Open on YouTube"; a bad link or a phone number
// is refused; the Posts tab lists it. Then the same at laptop size (form and preview side by side).
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/pro_flow.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
// The players come from other sites; this test only checks Echo builds the right frame.
await pg.route(/youtube|ytimg|tiktok|instagram|facebook|twitter|threads/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>player</body></html>' }));

await pg.goto(BASE + '/contributors/desk/post');
await pg.evaluate(() => localStorage.clear());
await pg.reload(); await pg.waitForTimeout(600);
if (!(await pg.getByText('Only contributors can post to the Tornship feed.').count())) fail('non-contributor was not stopped at the door');
await pg.evaluate(() => localStorage.setItem('echo:contributor:me', JSON.stringify({ id: 'me', name: 'Kamali B', headline: 'Code', location: 'Huye', roles: ['developer'], skills: [], languages: [], availability: 'now', about: '', verified: true, completed: 0, outcomes: 0 })));
await pg.reload(); await pg.waitForTimeout(600);
await pg.getByRole('heading', { name: 'Pro dashboard' }).waitFor();
if ((await pg.getByRole('link', { name: 'Post' }).first().getAttribute('aria-current')) !== 'page') fail('Post tab not marked current');

// Step 1 is only the link. A bad link is explained and nothing else shows.
await pg.getByLabel('Link').fill('https://evil.com/watch?v=abc');
if (!(await pg.getByText(/Use a public YouTube/).count())) fail('bad link not explained');
if (await pg.getByLabel('Caption').count()) fail('caption asked before a good link');
// The title and the real shape come from the platform (faked here: this computer cannot reach YouTube).
await pg.route(/\/api\/embed/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ title: 'How a clay pot keeps tomatoes fresh', author: 'Huye Market', ratio: 4 / 3 }) }));
await pg.getByLabel('Link').fill('https://www.youtube.com/watch?v=abcDEF12345&t=3');
await pg.getByLabel('Caption').waitFor();
await pg.waitForTimeout(500);
if ((await pg.getByLabel('Caption').inputValue()) !== 'How a clay pot keeps tomatoes fresh') fail('title not filled in from YouTube');
if (!(await pg.getByText('Title from YouTube').count())) fail('no note that the title came from YouTube');
if (!(await pg.locator('.pp-got').innerText()).includes('4:3')) fail('real 4:3 shape not used');
const box = await pg.locator('.pp-prev .em-box').boundingBox();
if (Math.abs(box.width / box.height - 4 / 3) > 0.02) fail('preview box is not 4:3: ' + box.width / box.height);
const prev = await pg.locator('.pp-prev iframe').getAttribute('src');
if (prev !== 'https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0&playsinline=1') fail('preview is not YouTube\'s player: ' + prev);
// Oasis picks the topic, the place is the contributor's own: no questions asked.
if (!(await pg.locator('.pp-chips').innerText()).includes('Food')) fail('Oasis did not pick Food');
if (!(await pg.locator('.pp-chips').innerText()).includes('Huye')) fail('place not taken from the profile');
const share = pg.getByRole('button', { name: 'Share', exact: true });
await pg.getByLabel('Caption').fill('Call 0788 123 456 for clay pots');
await share.click();
if (!(await pg.locator('#pp-err').innerText()).includes('phone numbers')) fail('phone number not refused');
await pg.getByLabel('Caption').fill('How a clay pot keeps tomatoes fresh');
// The draft survives leaving the page.
await pg.reload(); await pg.waitForTimeout(800);
if ((await pg.getByLabel('Caption').inputValue()) !== 'How a clay pot keeps tomatoes fresh') fail('draft not kept');
await share.click();
await pg.getByRole('heading', { name: 'In the feed' }).waitFor();
await pg.getByRole('button', { name: 'Share everywhere' }).waitFor();
console.log('PASS: only contributors post; link only -> instant preview in YouTube player, real 4:3 shape, title from YouTube -> Oasis topic, own place -> phone refused -> draft kept -> shared');

await pg.getByRole('link', { name: 'See post' }).click();
await pg.waitForURL(/\/post\/l/); await pg.waitForTimeout(800);
const card = pg.locator('.f-card').first();
const src = await card.locator('iframe').getAttribute('src');
if (!src?.startsWith('https://www.youtube-nocookie.com/embed/abcDEF12345')) fail('feed card does not use YouTube\'s player: ' + src);
if ((await card.locator('iframe').getAttribute('title')) !== 'YouTube video: How a clay pot keeps tomatoes fresh') fail('player has no name');
if ((await card.getByRole('link', { name: 'Open on YouTube' }).getAttribute('href')) !== 'https://www.youtube.com/watch?v=abcDEF12345') fail('Open on YouTube link wrong');
if (!(await card.getByRole('img', { name: 'Verified' }).count())) fail('verified tick missing on contributor post');
await card.getByRole('button', { name: /^(Act|Start)$/ }).waitFor();
await card.getByRole('button', { name: /Me too/ }).click();
console.log('PASS: post in the feed plays in YouTube\'s player, with Open on YouTube, verified tick, the main action and Me too');

await pg.goto(BASE + '/'); await pg.waitForTimeout(800);
if (!(await pg.locator('.f-card iframe[src*="youtube-nocookie.com/embed/abcDEF12345"]').count())) fail('home feed does not show the video');
await pg.goto(BASE + '/contributors/desk/posts'); await pg.waitForTimeout(600);
const row = pg.locator('.pr-row', { hasText: 'How a clay pot keeps tomatoes fresh' });
if (!(await row.innerText()).includes('1 me too')) fail('Posts tab count wrong: ' + await row.innerText());
// Feed keeps the 4:3 shape from YouTube.
await pg.goto(BASE + '/'); await pg.waitForTimeout(800);
const fb = await pg.locator('.f-card .em-box').first().boundingBox();
if (Math.abs(fb.width / fb.height - 4 / 3) > 0.02) fail('feed box is not 4:3');

// Analyse: a question someone posted gets a verdict and a line, shown on the post.
await pg.goto(BASE + '/contributors/desk/analyse'); await pg.waitForTimeout(600);
await pg.getByRole('button', { name: 'Analyse: Moto riders overpay because fuel prices change daily' }).click();
await pg.getByRole('button', { name: 'Needs proof' }).click();
await pg.getByLabel('Why? (optional)').fill('Only one rider asked. Ask five at the station.');
await pg.getByRole('button', { name: 'Save' }).click();
await pg.getByRole('button', { name: 'Edit: Moto riders overpay because fuel prices change daily' }).waitFor();
await pg.goto(BASE + '/post/seed-moto'); await pg.waitForTimeout(600);
const an = (await pg.locator('.f-card').first().locator('.f-an').innerText()).replace(/\s+/g, ' ');
if (!an.includes('Kamali B : Needs proof · Only one rider asked') && !an.includes('Kamali B: Needs proof · Only one rider asked')) fail('analysis not shown on the post: ' + an);
console.log('PASS: Analyse tab -> verdict + one line -> shown on the post');

// Notifications: a help request waiting on me and a new question, with an unread count that clears.
await pg.evaluate(() => {
  localStorage.setItem('echo:help', JSON.stringify([{ id: 'n1', postId: 'seed-print', title: 'Printing costs too much', helperId: 'me', helperName: 'Kamali B', status: 'asked', practice: true, at: Date.now(), updated: Date.now(), ask: 'x', msgs: [] }]));
});
await pg.goto(BASE + '/contributors/desk'); await pg.waitForTimeout(600);
const tab = pg.getByRole('link', { name: /Alerts/ });
if (!/Alerts\s*\d/.test(await tab.innerText())) fail('no unread count on Alerts');
await tab.click(); await pg.waitForTimeout(600);
if (!(await pg.getByText('Set a price: Printing costs too much').count())) fail('help request not in notifications');
await pg.goto(BASE + '/contributors/desk'); await pg.waitForTimeout(600);
if (/\d/.test(await pg.getByRole('link', { name: /Alerts/ }).innerText())) fail('unread count did not clear');
console.log('PASS: Notifications show the help request, unread count clears after opening');
console.log('PASS: home feed shows it; Posts tab lists it with real counts');

// Other platforms build their own players.
const players = {
  'https://www.tiktok.com/@a/video/7351234567890123456': 'https://www.tiktok.com/player/v1/7351234567890123456',
  'https://www.instagram.com/reel/C1a2b3c4d5/': 'https://www.instagram.com/reel/C1a2b3c4d5/embed/',
  'https://x.com/someone/status/1790000000000000000': 'https://platform.twitter.com/embed/Tweet.html?id=1790000000000000000',
};
await pg.goto(BASE + '/contributors/desk/post'); await pg.waitForTimeout(500);
for (const [link, want] of Object.entries(players)) {
  if (await pg.getByRole('button', { name: 'Change link' }).count()) await pg.getByRole('button', { name: 'Change link' }).click();
  await pg.getByLabel('Link').fill(link); await pg.waitForTimeout(300);
  const s = await pg.locator('.pp-prev iframe').getAttribute('src');
  if (!s?.startsWith(want)) fail(`${link} -> ${s}`);
}
console.log('PASS: TikTok, Instagram and X links preview in their own players');

// Laptop: form and preview side by side, no sideways scroll.
await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(400);
const f = await pg.locator('.pp-form').boundingBox(), p = await pg.locator('.pp-prev').boundingBox();
if (!(f.x > p.x + p.width - 1)) fail('form not beside the preview on laptop');
for (const w of [320, 360, 412, 600, 820, 1024, 1920]) {
  await pg.setViewportSize({ width: w, height: 800 }); await pg.waitForTimeout(200);
  const sx = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (sx > 0) fail(`sideways scroll at ${w}px`);
}
console.log('PASS: laptop shows form and preview side by side; no sideways scroll from 320 to 1920');
if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
