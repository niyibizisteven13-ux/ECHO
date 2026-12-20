// Accessibility check: runs axe-core (WCAG 2.1 and 2.2 A + AA rules) on every screen at phone size,
// plus Echo's own rules: every button and link outside a sentence is at least 44 x 44 px,
// and nothing on screen is a colour emoji (Echo is black and white; icons are line icons).
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/a11y.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axe = require('axe-core');

const BASE = process.env.BASE || 'http://localhost:3111';
const PAGES = ['/', '/this-page-does-not-exist', '/offline', '/discover', '/solve', '/contributors', '/you', '/new', '/new?step=edit', '/new?step=share', '/join', '/login', '/connect', '/help/ask/seed-print', '/contributors/desk', '/post/seed-print', '/solve/seed-print', '/solve/seed-tomato', '/team/seed-moto', '/help/a11y-priced', '/help/a11y-asked', '/help/a11y-done', '/contributors/desk/post', '/contributors/desk/posts', '/contributors/desk/analyse', '/contributors/desk/notifications', '/post/l-a11y-yt', '/post/l-a11y-tt', '/post/a11y-photos', '/post/a11y-doc', '/post/a11y-art', '/pro', '/rules', '/report/seed-water', '/post/seed-water', '/post/seed-pitch', '/invest/seed-pitch'];

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: Number(process.env.A11Y_W || 390), height: Number(process.env.A11Y_H || 844) } });
let total = 0;
// Paid help screens need requests on the phone: one waiting for the solver to pay, one waiting for my price (I am the helper), one done.
await pg.goto(BASE + '/');
await pg.evaluate(() => {
  const base = { postId: 'seed-print', title: 'Printing costs too much near campus', helperName: 'Aline M.', helperVerified: true, practice: true, at: 1, updated: 1,
    ask: 'Find me 2 printers near Huye', msgs: [{ id: 'm1', from: 'solver', text: 'Find me 2 printers near Huye', at: 1, via: 'app' }, { id: 'm2', from: 'helper', text: 'Which area?', at: 2, via: 'whatsapp' }] };
  localStorage.setItem('echo:help', JSON.stringify([
    { ...base, id: 'a11y-priced', helperId: 'c-1', sample: true, status: 'priced', price: 5000, fee: 500, payout: 4500 },
    { ...base, id: 'a11y-asked', helperId: 'me', status: 'asked' },
    { ...base, id: 'a11y-done', helperId: 'c-1', status: 'done', price: 5000, fee: 500, payout: 4500 },
  ]));
  // A post draft with a photo: /new asks to continue it, and the edit and share steps open.
  localStorage.setItem('echo:draft:post', JSON.stringify({ v: 1, at: 1, step: 'share', mode: 'photo', text: 'Bus to Huye is full every morning.',
    photo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDGgAQwBAD0PAwH7m2/9AAAAAElFTkSuQmCC' }));
  // Contributor posts with links from other apps: a YouTube video and a TikTok, plus a draft on the Post tab.
  const by = { name: 'Kamali B', verified: true, contributor: true };
  localStorage.setItem('echo:problems', JSON.stringify([
    { id: 'l-a11y-yt', at: 1, title: 'How a clay pot keeps tomatoes fresh', body: 'Made at Huye market.', area: 'Huye', category: 'food', anon: false, origin: 'social',
      source: { ...by, url: 'https://www.youtube.com/watch?v=abcDEF12345' }, media: { kind: 'embed', embed: { platform: 'youtube', id: 'abcDEF12345', url: 'https://www.youtube.com/watch?v=abcDEF12345', shape: 'wide' } } },
    { id: 'l-a11y-tt', at: 1, title: 'Moto riders share fuel prices each morning', area: 'Kigali', category: 'transport', anon: false, origin: 'social',
      source: { ...by, url: 'https://www.tiktok.com/video/7351234567890123456' }, media: { kind: 'embed', embed: { platform: 'tiktok', id: '7351234567890123456', url: 'https://www.tiktok.com/video/7351234567890123456', shape: 'tall' } } },
    // A photo collection, a document link and an article.
    { id: 'a11y-photos', at: 1, title: 'Three stalls at Nyabugogo with no shade', area: 'Kigali', category: 'work', anon: true, origin: 'direct', media: { kind: 'photos', n: 3, ratio: 0.8 } },
    { id: 'a11y-doc', at: 1, title: 'District water report 2026', area: 'Huye', category: 'water', anon: true, origin: 'direct', media: { kind: 'doc', doc: { url: 'https://example.org/water-report.pdf', name: 'water report', host: 'example.org', type: 'PDF' } } },
    { id: 'a11y-art', at: 1, title: 'Why bus queues in Huye are so long', area: 'Huye', category: 'transport', anon: true, origin: 'direct',
      media: { kind: 'article', body: 'Every morning the queue starts at six.\n\n## What we counted\n- 40 people at 6:30\n- 2 buses by 7:00\n\nThe fix could be a shared moto list.' } },
  ]));
  const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDGgAQwBAD0PAwH7m2/9AAAAAElFTkSuQmCC';
  for (let i = 0; i < 3; i++) localStorage.setItem('echo:img:a11y-photos#' + i, dot);
  localStorage.setItem('echo:comments:a11y-art', JSON.stringify([{ id: 'c1', by: 'Aline', text: 'Same at Rubavu.', at: 1 }]));
  localStorage.setItem('echo:pro:draft', JSON.stringify({ link: 'https://youtu.be/abcDEF12345', title: 'Clay pot cooler for market sellers', text: '', area: 'Huye', topic: '' }));
  localStorage.setItem('echo:contributor:me', JSON.stringify({ id: 'me', name: 'Kamali B', headline: 'Code', location: 'Huye', roles: ['developer'], skills: [], languages: [], availability: 'now', about: '', verified: true, completed: 0, outcomes: 0 }));
});
for (const path of PAGES) {
  await pg.goto(BASE + path);
  await pg.waitForTimeout(900);
  await pg.addScriptTag({ content: axe.source });
  const r = await pg.evaluate(async () => {
    const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    const out = res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 3).map((x) => x.target.join(' ') + ' | ' + (x.failureSummary || '').split('\n')[1]) }));
    // Echo rule: 44px tap targets (links inside running text and the step bar are exempt).
    const small = [...document.querySelectorAll('button, a[href], [role=switch], input, textarea')].filter((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || el.closest('p, h2, h3, .scseg') || el.matches('input, textarea')) return false;
      return Math.round(r.width) < 44 || Math.round(r.height) < 44;
    }).map((el) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    if (small.length) out.push({ id: 'echo-tap-44', impact: 'serious', n: small.length, ex: small.slice(0, 4) });
    // Echo rule: black and white, no colour emoji in visible text.
    const EMO = /\p{Extended_Pictographic}/u;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const emo = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement;
      if (!el || el.closest('.gl-mono, script, style, svg') || !EMO.test(n.textContent || '')) continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.height) emo.push(`${el.tagName.toLowerCase()}.${el.className} "${(n.textContent || '').trim().slice(0, 30)}"`);
    }
    if (emo.length) out.push({ id: 'echo-mono', impact: 'moderate', n: emo.length, ex: emo.slice(0, 6) });
    return out;
  });
  total += r.reduce((s, v) => s + v.n, 0);
  console.log(`\n${path}: ${r.length ? r.length + ' rule(s) failed' : 'pass'}`);
  for (const v of r) { console.log(`  ${v.impact} ${v.id} x${v.n}`); v.ex.forEach((e) => console.log('    ' + e.slice(0, 200))); }
}
await b.close();
console.log(`\nTotal problems: ${total}`);
process.exit(total ? 1 : 0);
