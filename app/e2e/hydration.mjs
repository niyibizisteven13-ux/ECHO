// Hydration check: the server's HTML must match the browser's first render on every screen,
// even when this phone already has data (me too, saved, stars, an account, my own posts).
// Reading localStorage, Date.now() or Math.random() while rendering breaks this; use useLocal() instead.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/hydration.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3111';
const PAGES = ['/', '/discover', '/discover?show=people', '/solve', '/contributors', '/you', '/new', '/join', '/login', '/post/seed-print', '/post/seed-water',
  '/solve/seed-print', '/help/ask/seed-print', '/contributors/desk', '/contributors/desk/posts', '/contributors/desk/analyse', '/contributors/desk/notifications', '/settings', '/settings/oasis', '/oasis', '/terms', '/privacy', '/admin', '/pro'];
const SIZES = [{ width: 390, height: 844 }, { width: 1280, height: 800 }, { width: 1600, height: 900 }];
const BAD = /hydrat|did not match|didn't match|Minified React error #(418|423|425)/i;

const b = await chromium.launch();
let problems = 0;
for (const viewport of SIZES) {
  const pg = await b.newPage({ viewport });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error' && BAD.test(m.text())) errs.push(m.text().slice(0, 200)); });
  pg.on('pageerror', (e) => { if (BAD.test(e.message)) errs.push(e.message.slice(0, 200)); });
  await pg.goto(BASE + '/');
  await pg.evaluate(() => {
    // This phone said "me too" on every sample post, saved some and gave stars: counts and order then differ from the server's.
    for (const id of ['seed-print', 'seed-tomato', 'seed-moto', 'seed-water', 'seed-rooms', 'seed-maize', 'seed-foodloss', 'seed-update'])
      localStorage.setItem('echo:me:' + id, JSON.stringify({ experienced: true, answers: null, saved: id.length % 2 === 0, rating: 5 }));
    localStorage.setItem('echo:problems', JSON.stringify([{ id: 'h-mine', at: Date.now() - 3600000, title: 'Bus to Huye is full every morning', area: 'Huye', category: 'transport', anon: false, origin: 'community' }]));
    localStorage.setItem('echo:account', JSON.stringify({ id: 'acc', name: 'Aline M', roles: [], topics: ['transport'], area: 'Huye', bio: '', at: 1 }));
  });
  for (const path of PAGES) {
    errs.length = 0;
    await pg.goto(BASE + path, { waitUntil: 'networkidle' });
    await pg.waitForTimeout(300);
    if (errs.length) { problems += errs.length; console.log(`FAIL ${viewport.width}px ${path}\n  ${errs.join('\n  ')}`); }
  }
  await pg.close();
}
// An unknown address answers 404 with Echo's own screen, inside the app.
{
  const pg = await b.newPage();
  const res = await pg.goto(BASE + '/no-such-page');
  const ok = res.status() === 404 && await pg.getByRole('heading', { name: 'Page not found' }).isVisible() && await pg.getByRole('link', { name: 'Go home' }).isVisible();
  if (!ok) { problems++; console.log('FAIL /no-such-page: expected 404 with "Page not found" and "Go home"'); }
}
await b.close();
console.log(problems ? `Hydration problems: ${problems}` : 'Hydration: PASS');
process.exit(problems ? 1 : 0);
