// Accessibility check: runs axe-core (WCAG 2.1 and 2.2 A + AA rules) on every screen at phone size,
// plus Echo's own rules: every button and link outside a sentence is at least 44 x 44 px,
// and nothing on screen is a colour emoji (Echo is black and white; icons are line icons).
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/a11y.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axe = require('axe-core');

const BASE = process.env.BASE || 'http://localhost:3111';
import { PAGES, seed } from './seed.mjs';

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: Number(process.env.A11Y_W || 390), height: Number(process.env.A11Y_H || 844) } });
let total = 0;
// Paid help screens need requests on the phone: one waiting for the solver to pay, one waiting for my price (I am the helper), one done.
await seed(pg, BASE);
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
