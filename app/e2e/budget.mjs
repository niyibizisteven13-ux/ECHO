// Speed budget: how much JavaScript each screen makes a phone download on first open (compressed).
// Echo is used on low-cost Android phones and paid data, so every kilobyte counts.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/budget.mjs
import { gzipSync } from 'node:zlib';

const BASE = process.env.BASE || 'http://localhost:3111';
// Kilobytes of gzipped JavaScript on first load. React and Next.js alone are about 157 KB; Echo's own code is the rest.
// Lower this as screens get lighter; never raise it without a reason in the PR.
const BUDGET_KB = Number(process.env.BUDGET_KB || 215);
const PAGES = ['/', '/discover', '/solve', '/you', '/new', '/join', '/login', '/post/seed-print', '/solve/seed-print', '/help/ask/seed-print', '/contributors/desk'];

const sizes = new Map();
async function kb(src) {
  if (!sizes.has(src)) sizes.set(src, fetch(BASE + src).then((r) => r.arrayBuffer()).then((b) => gzipSync(Buffer.from(b), { level: 9 }).length / 1024));
  return sizes.get(src);
}
let worst = 0, failed = 0;
for (const path of PAGES) {
  const html = await (await fetch(BASE + path)).text();
  const scripts = [...new Set([...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]))];
  const total = (await Promise.all(scripts.map(kb))).reduce((a, b) => a + b, 0);
  worst = Math.max(worst, total);
  const over = BUDGET_KB && total > BUDGET_KB;
  if (over) failed++;
  console.log(`${over ? 'OVER' : 'ok  '} ${total.toFixed(0).padStart(4)} KB  ${scripts.length} files  ${path}`);
}
console.log(`Heaviest screen: ${worst.toFixed(0)} KB${BUDGET_KB ? ` (budget ${BUDGET_KB} KB)` : ''}`);
process.exit(failed ? 1 : 0);
