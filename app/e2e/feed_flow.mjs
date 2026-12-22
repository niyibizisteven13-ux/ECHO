// Feed at production standard: one muted video preview plays at a time while scrolling (YouTube's own player,
// started and paused through its API), the still shows until the player loads, autoplay respects Off and Data
// Saver, and photos keep their own shape. The players are faked: this computer cannot reach YouTube.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
// A fake player that tells the page every command it gets.
await pg.route(/youtube-nocookie\.com\/embed/, (r) => r.fulfill({ contentType: 'text/html', body: '<html><body style="margin:0;background:#222"><script>addEventListener("message",(e)=>{try{const d=JSON.parse(e.data);if(d.func)parent.postMessage({fake:d.func,src:location.pathname},"*")}catch{}})</script></body></html>' }));
await pg.context().route(/ytimg|tiktok|instagram/, (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { window.__cmds = []; addEventListener('message', (e) => { if (e.data && e.data.fake) window.__cmds.push(e.data.fake + ' ' + e.data.src.split('/').pop()); }); });

await pg.goto(BASE + '/');
await pg.evaluate(() => {
  localStorage.clear();
  const ids = ['aaaaaaaaaa1', 'bbbbbbbbbb2', 'ccccccccc3c'];
  const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
  const dot = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').fillRect(0, 0, w, h); return k.toDataURL('image/png'); };
  localStorage.setItem('echo:img:ph-wide', dot(400, 200));
  localStorage.setItem('echo:problems', JSON.stringify([
    ...ids.map((id, i) => ({ id: 'v' + i, at: Date.now() - i * 1000, title: 'Video number ' + i + ' about water pumps', category: 'water', anon: true, origin: 'direct', evidence: ev,
      media: { kind: 'embed', embed: { platform: 'youtube', id, url: 'https://www.youtube.com/watch?v=' + id, shape: 'wide', ratio: 16 / 9 } } })),
    { id: 'ph-wide', at: Date.now() - 9000, title: 'A wide photo of the market', category: 'food', anon: true, origin: 'direct', evidence: ev, media: { kind: 'photo', ratio: 2 } },
  ]));
});
await pg.reload(); await pg.waitForTimeout(1500);
const actives = () => pg.locator('.em-box[data-active=true]').count();
if ((await actives()) !== 1) fail('not exactly one preview playing at the top: ' + await actives());
const first = await pg.locator('.em-box').first().getAttribute('data-active');
if (first !== 'true') fail('first video is not the one playing');
const src0 = await pg.locator('.em-box iframe').first().getAttribute('src');
if (!src0.includes('enablejsapi=1') || !src0.includes('mute=1')) fail('preview is not muted through the API: ' + src0);
if (!(await pg.locator('.em-box').first().evaluate((e) => e.classList.contains('ready')))) fail('player never showed (still stayed on top)');

// Scroll the second video into view: the first pauses, the second plays.
await pg.locator('.em-box').nth(1).scrollIntoViewIfNeeded();
await pg.locator('.em-box').nth(1).evaluate((e) => e.scrollIntoView({ block: 'center' }));
await pg.waitForTimeout(1500);
if ((await pg.locator('.em-box').nth(1).getAttribute('data-active')) !== 'true') fail('second video did not take over');
if ((await actives()) !== 1) fail('more than one playing after scroll');
const cmds = await pg.evaluate(() => window.__cmds);
if (!cmds.some((c) => c.startsWith('pauseVideo aaaaaaaaaa1'))) fail('first video was not paused: ' + cmds.join(','));
if (!cmds.some((c) => c.startsWith('playVideo bbbbbbbbbb2'))) fail('second video was not played: ' + cmds.join(','));

// Photos keep their shape: a 2:1 photo is about twice as wide as tall.
const ph = pg.locator('.m-ph').first();
await ph.scrollIntoViewIfNeeded();
const box = await ph.boundingBox();
if (Math.abs(box.width / box.height - 1.91) > 0.05) fail('wide photo not shown at 1.91:1 (the widest Tornship shows): ' + box.width / box.height);

// Autoplay Off: nothing plays.
await pg.evaluate(() => localStorage.setItem('echo:autoplay', 'off'));
await pg.reload(); await pg.waitForTimeout(800); await pg.locator('.em-box').first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(1200);
if ((await actives()) !== 0) fail('a preview played with autoplay off');
const off = await pg.locator('.em-box iframe').first().getAttribute('src');
if (off.includes('autoplay=1')) fail('autoplay off still asked the player to autoplay');

// Settings shows and changes it.
await pg.goto(BASE + '/you'); await pg.waitForTimeout(600);
await pg.getByRole('link', { name: 'Settings and privacy' }).click();
await pg.waitForURL(/\/settings/);
await pg.getByRole('button', { name: /Autoplay videos/ }).click();
if ((await pg.evaluate(() => localStorage.getItem('echo:autoplay'))) !== 'auto') fail('setting did not change');

// A TikTok post keeps the person inside Echo: the player cannot open TikTok, no "Open on TikTok" link,
// and comments open in Echo's own sheet with no link out.
await pg.goto(BASE + '/');
await pg.evaluate(() => {
  const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
  const id = '7351234567890123456';
  localStorage.setItem('echo:problems', JSON.stringify([{ id: 'tt1', at: Date.now(), title: 'My first TikTok about bus fares', category: 'transport', anon: true, origin: 'direct', evidence: ev,
    media: { kind: 'embed', embed: { platform: 'tiktok', id, url: 'https://www.tiktok.com/video/' + id, shape: 'tall' } } }]));
});
await pg.reload(); await pg.waitForTimeout(1200);
const tt = pg.locator('article', { has: pg.locator('.em-box[data-platform=tiktok]') }).first();
const ttFrame = tt.locator('.em-box iframe');
await ttFrame.waitFor({ state: 'attached' });
const sb = await ttFrame.getAttribute('sandbox');
if (sb.includes('allow-popups')) fail('TikTok player may open TikTok: ' + sb);
const ttSrc = await ttFrame.getAttribute('src');
if (!ttSrc.includes('loop=1') || !ttSrc.includes('description=0')) fail('TikTok player shows its end screen or caption links: ' + ttSrc);
if (await tt.locator('a[href*="tiktok.com"]').count()) fail('TikTok post links out to TikTok');
// Like Instagram: a tall TikTok fills a 4:5 card edge to edge (no space at the sides), the player centred and trimmed.
const fit = await tt.evaluate((el) => {
  const m = el.querySelector('.f-media').getBoundingClientRect(), b = el.querySelector('.em-box').getBoundingClientRect(), f = el.querySelector('.em-box iframe').getBoundingClientRect();
  return { side: m.width - b.width, ratio: b.width / b.height, over: f.height - b.height, fw: f.width - b.width };
});
if (fit.side > 1 || Math.abs(fit.ratio - 0.8) > 0.02 || fit.over <= 0 || Math.abs(fit.fw) > 1) fail('TikTok does not fill its card: ' + JSON.stringify(fit));
// Laptop, like Instagram on the web: the mouse over a video plays it at once, even when it is mostly off screen.
await pg.evaluate(() => { const r = document.querySelector('.em-box[data-platform=tiktok]').getBoundingClientRect(); window.scrollBy(0, r.top + r.height * 0.7); });
await pg.waitForTimeout(400);
if ((await tt.locator('.em-box').getAttribute('data-active')) !== 'false') fail('TikTok still active when mostly off screen');
const vis = await tt.locator('.em-box').boundingBox();
await pg.mouse.move(vis.x + vis.width / 2, vis.y + vis.height - 20);
await pg.waitForTimeout(200);
if ((await tt.locator('.em-box').getAttribute('data-active')) !== 'true') fail('mouse over a video did not play it');
await pg.mouse.move(1, 1);
await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(400);
// Like Instagram: TikTok's own buttons are hidden; the still stays until TikTok says it is ready; then a tap turns sound on.
if (!ttSrc.includes('controls=0')) fail('TikTok feed player shows TikTok buttons: ' + ttSrc);
const tiktokSays = (type, value = null) => tt.evaluate((el, [type, value]) => {
  const w = el.querySelector('iframe')?.contentWindow;
  window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.tiktok.com', source: w, data: { 'x-tiktok-player': true, type, value } }));
}, [type, value]);
await tiktokSays('onPlayerReady');
await tiktokSays('onStateChange', 1);
await tt.getByRole('button', { name: 'Turn sound on' }).click();
await tt.getByRole('button', { name: 'Turn sound off' }).waitFor();
// The browser blocking autoplay (TikTok code 3002) is not a broken video: the player stays and a tap plays it.
await tiktokSays('onPlayerError', { errorCode: 3002, errorType: 'AUTOPLAY_ERROR' });
await tiktokSays('onStateChange', 2);
if (await tt.locator('.em-fail').count()) fail('blocked autoplay was shown as a broken video');
await tt.getByRole('button', { name: 'Play video' }).waitFor();
// When TikTok refuses to play (it does on localhost: "request quota exceeded"), its "Watch now" screen never shows.
await tiktokSays('onPlayerError', { errorCode: 2005, errorType: 'rate_limited' });
await tt.locator('.em-fail').waitFor();
if (await tt.locator('.em-box iframe').count()) fail('TikTok refusal screen still on the page');
const here = pg.url();
await tt.getByRole('button', { name: /^Comments/ }).click();
const cs = pg.getByRole('dialog', { name: 'Comments' });
await cs.waitFor();
if (await cs.locator('a[href^="http"]').count()) fail('comments sheet links out to another app');
await cs.getByLabel('Add a comment').fill('Same fare problem in Huye.');
await cs.getByRole('button', { name: 'Post comment' }).click();
await cs.getByText('Same fare problem in Huye.').waitFor();
if (pg.url() !== here || pg.context().pages().length !== 1) fail('commenting on a TikTok left Echo');
await pg.keyboard.press('Escape');

// Discover, like Instagram's Explore: a TikTok tile shows the video's own cover, drawn by TikTok's player, still and
// silent, with no buttons; tapping the tile still opens the post.
await pg.goto(BASE + '/discover'); await pg.waitForTimeout(1200);
const tile = pg.locator('.g-tile', { has: pg.locator('.em-box[data-platform=tiktok]') }).first();
const coverFrame = tile.locator('iframe');
await coverFrame.waitFor({ state: 'attached' });
const cs1 = await coverFrame.getAttribute('src');
if (!cs1.includes('autoplay=0') || !cs1.includes('controls=0')) fail('TikTok cover in Discover is not still: ' + cs1);
if ((await coverFrame.evaluate((f) => getComputedStyle(f).pointerEvents)) !== 'none') fail('TikTok cover catches taps');
await tile.click();
await pg.waitForURL(/\/post\//);
await pg.goto(BASE + '/');

// Instagram: the still stays until Instagram's page says it loaded (and how tall it is); if it never does
// (Instagram refused or sent an error page), Echo's own card shows, never a broken page.
await pg.evaluate(() => {
  const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
  const mk = (id, code) => ({ id, at: Date.now(), title: 'Reel ' + id, category: 'transport', anon: true, origin: 'direct', evidence: ev,
    media: { kind: 'embed', embed: { platform: 'instagram', id: code, url: 'https://www.instagram.com/reel/' + code + '/', shape: 'tall' } } });
  localStorage.setItem('echo:problems', JSON.stringify([mk('ig1', 'C1a2b3c4d5'), mk('ig2', 'C9z8y7x6w5')]));
});
await pg.goto(BASE + '/'); await pg.waitForTimeout(1200);
const ig = pg.locator('.em-box[data-platform=instagram]');
await ig.first().locator('iframe').waitFor({ state: 'attached' });
await ig.first().evaluate((el) => {
  window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.instagram.com', source: el.querySelector('iframe').contentWindow, data: JSON.stringify({ type: 'MEASURE', details: { height: 640 } }) }));
});
await pg.waitForTimeout(200);
const igOk = await ig.first().evaluate((el) => ({ ready: el.classList.contains('ready'), h: Math.round(el.getBoundingClientRect().height) }));
const igW = await ig.first().evaluate((el) => el.closest('.f-media').getBoundingClientRect().width - el.getBoundingClientRect().width);
if (igW > 1) fail('Instagram post leaves space at the side: ' + igW);
if (!igOk.ready || Math.abs(igOk.h - 640) > 2) fail('Instagram post did not show at its own height: ' + JSON.stringify(igOk));
await ig.nth(1).scrollIntoViewIfNeeded();
await ig.nth(1).locator('.em-fail').waitFor({ timeout: 20000 });
if (await ig.nth(1).locator('iframe').count()) fail('a failed Instagram post still shows its page');

// YouTube comments show inside Echo, each once: one already posted on Echo word for word is not shown again.
// Through the context: the service worker answers /api/comments, and only context routes see its requests.
await pg.context().route(/\/api\/comments\?v=/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ comments: [
  { by: 'kalisa', text: 'We had the same pump problem in Nyagatare.', likes: 3, at: '2026-12-01T00:00:00Z' },
  { by: 'uwase', text: 'Ask the sector office, they fixed ours in a week.', likes: 0, at: '' },
] }) }));
await pg.evaluate(() => {
  const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
  localStorage.setItem('echo:problems', JSON.stringify([{ id: 'yt1', at: Date.now(), title: 'Water pump video', category: 'water', anon: true, origin: 'direct', evidence: ev,
    media: { kind: 'embed', embed: { platform: 'youtube', id: 'aaaaaaaaaa1', url: 'https://www.youtube.com/watch?v=aaaaaaaaaa1', shape: 'wide', ratio: 16 / 9 } } }]));
  localStorage.setItem('echo:comments:yt1', JSON.stringify([{ id: 'c1', at: Date.now(), by: 'Aline', text: 'We had the same pump problem in Nyagatare!' }]));
});
await pg.reload(); await pg.waitForTimeout(1000);
await pg.locator('article').first().getByRole('button', { name: /^Comments/ }).click();
const ys = pg.getByRole('dialog', { name: 'Comments' });
await ys.getByText('From YouTube').waitFor();
if ((await ys.getByText(/same pump problem in Nyagatare/).count()) !== 1) fail('a YouTube comment already on Echo showed twice');
if (!(await ys.getByLabel('Comments on YouTube').getByText('Ask the sector office').count())) fail('YouTube comment missing');
if (await ys.locator('a[href^="http"]').count()) fail('comments sheet links out');
await pg.keyboard.press('Escape');

// A player that keeps its first size is told again when the card changes size (window narrowed or widened):
// the frame always matches the card and the player inside gets a fresh resize after the card settles.
{
  const rp = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await rp.route(/youtube-nocookie\.com\/embed/, (r) => r.fulfill({ contentType: 'text/html', body: '<html><body style="margin:0"><script>let n=0;addEventListener("resize",()=>{n++;parent.postMessage({rs:n,w:innerWidth},"*")})</script></body></html>' }));
  await rp.context().route(/ytimg|tiktok|instagram/, (r) => r.fulfill({ status: 204, body: '' }));
  await rp.addInitScript(() => { window.__rs = []; addEventListener('message', (e) => { if (e.data && e.data.rs) window.__rs.push(e.data.w); }); });
  await rp.goto(BASE + '/');
  await rp.evaluate(() => {
    const ev = { affected: 1, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: '', alternative: '', lossVerified: false, sources: 0 };
    localStorage.setItem('echo:problems', JSON.stringify([{ id: 'rs1', at: Date.now(), title: 'Resize me', category: 'water', anon: true, origin: 'direct', evidence: ev,
      media: { kind: 'embed', embed: { platform: 'youtube', id: 'rrrrrrrrrr1', url: 'https://www.youtube.com/watch?v=rrrrrrrrrr1', shape: 'wide', ratio: 16 / 9 } } }]));
  });
  await rp.reload(); await rp.waitForTimeout(1200);
  await rp.setViewportSize({ width: 480, height: 724 }); await rp.waitForTimeout(900);
  const [bw, fw] = await rp.locator('.em-box').first().evaluate((x) => [x.getBoundingClientRect().width, x.querySelector('iframe').getBoundingClientRect().width]);
  if (Math.abs(bw - 480) > 1 || Math.abs(fw - bw) > 1) fail(`video not full width after narrowing: box ${bw}, frame ${fw}`);
  const rs = await rp.evaluate(() => window.__rs);
  if (rs.length < 2 || rs[rs.length - 1] !== 480) fail('player was not told the new size again: ' + rs.join(','));
  await rp.close();
}

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
console.log('PASS: one muted preview at a time while scrolling (play and pause through YouTube API), still until loaded, photo shape kept, autoplay off respected, TikTok posts and their comments stay inside Echo, TikTok plays Instagram-style (tap for sound) and its refusal screen never shows, YouTube comments shown once, players redraw at full width after a resize');
