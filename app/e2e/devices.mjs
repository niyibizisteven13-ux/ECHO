// Every screen on every kind of device: small phone to wide desktop, portrait and landscape.
// Fails on sideways scroll, anything poking past the screen edge, page errors or React errors.
// SHOTS=dir saves a full-page screenshot of each screen at each size for a person to review.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/devices.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { PAGES, seed } from './seed.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3111';
const SHOTS = process.env.SHOTS;
export const DEVICES = [
  { name: 'small-phone', width: 320, height: 640 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'large-phone', width: 430, height: 932 },
  { name: 'phone-landscape', width: 844, height: 390 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'tablet-landscape', width: 1024, height: 768 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1600, height: 900 },
  { name: 'wide', width: 1920, height: 1080 },
];
const pages = PAGES.filter((p) => !process.env.ONLY || p === process.env.ONLY);
const IGNORE = /net::ERR|Failed to load resource|youtube|ytimg|tiktok|instagram|facebook|twitter|threads|google|Permissions policy violation: unload/i; // Tornship never uses unload; embedded players do

if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch();
let problems = 0;
for (const d of DEVICES.filter((x) => !process.env.DEVICE || x.name === process.env.DEVICE)) {
  const ctx = await b.newContext({ viewport: { width: d.width, height: d.height }, deviceScaleFactor: 1, hasTouch: d.width < 900, serviceWorkers: 'block' });
  // Layout is what is checked here, not other apps' players: their frames stay empty so their own errors never count.
  await ctx.route((u) => /(^|\.)(tiktok|tiktokcdn-us|youtube|youtube-nocookie|ytimg|instagram|facebook|twitter|threads)\.(com|net)$/.test(u.hostname), (r) => r.fulfill({ status: 204, body: '' }));
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)));
  // Only Echo's own errors count: players from YouTube, TikTok and others log their own inside their frames.
  const ours = (m) => { const u = m.location()?.url || ''; return !u || u.startsWith(BASE); };
  pg.on('console', (m) => { if (m.type() === 'error' && ours(m) && !IGNORE.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  await seed(pg, BASE);
  for (const path of pages) {
    errs.length = 0;
    await pg.goto(BASE + path, { waitUntil: 'load' });
    await pg.waitForTimeout(700);
    const bad = await pg.evaluate(() => {
      const out = [];
      const W = window.innerWidth, doc = document.scrollingElement;
      if (doc.scrollWidth > W + 1) out.push(`sideways scroll: page is ${doc.scrollWidth}px on a ${W}px screen`);
      // Visible things sticking out past the right edge (carousels and scrollers that clip are fine).
      const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true; } return false; };
      const poke = [...document.querySelectorAll('body *')].filter((el) => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.position !== 'fixed' && r.right > W + 1 && !clipped(el);
      }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ends at ${Math.round(el.getBoundingClientRect().right)}px`);
      if (poke.length) out.push('past the edge: ' + poke.join(', '));
      // Words spilling out of their own button, link or chip (they overlap the next one).
      const spill = [...document.querySelectorAll('button, a, [role=tab], label')].filter((el) => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        if (!r.width || s.visibility === 'hidden' || s.overflowX !== 'visible') return false;
        // Only the words themselves (badges and dots placed on purpose are absolutely positioned and skipped).
        for (const n of el.childNodes) {
          if (n.nodeType !== 3 || !n.textContent.trim()) continue;
          const rg = document.createRange(); rg.selectNodeContents(n);
          const t = rg.getBoundingClientRect();
          if (t.right > r.right + 1 || t.left < r.left - 1) return true;
        }
        return false;
      }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.textContent || '').trim().slice(0, 24)}"`);
      if (spill.length) out.push('text spills out: ' + spill.join(', '));
      return out;
    });
    const all = [...bad, ...errs];
    if (all.length) { problems += all.length; console.log(`FAIL ${d.name} ${d.width}x${d.height} ${path}\n  ${all.join('\n  ')}`); }
    if (SHOTS) await pg.screenshot({ path: `${SHOTS}/${d.name}${path.replace(/[/?=]/g, '_') || '_home'}.png`, fullPage: true });
  }
  await ctx.close();
}
await b.close();
const sizes = DEVICES.filter((x) => !process.env.DEVICE || x.name === process.env.DEVICE).length;
console.log(problems ? `Device problems: ${problems}` : `Devices: PASS (${pages.length} screens x ${sizes} sizes)`);
process.exit(problems ? 1 : 0);
