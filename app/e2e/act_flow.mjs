// The main button fits the post (phone size):
// 1. Water in Gikondo -> Report -> letter to WASAC built from the post -> Copy -> "Reported to WASAC Group" on the post.
// 2. A phone number typed into the letter is refused.
// 3. A pitch -> Invest opens the offer sheet (Echo never moves money).
// 4. Students' printing (people would pay) -> Start; More ways lists Act too.
// 5. A leader sees Respond on a public problem, not Report.
// Needs a running app: npm run build && OASIS_MOCK=1 npx next start -p 3111, then: node e2e/act_flow.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3111';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));

await pg.goto(BASE + '/post/seed-water');
await pg.evaluate(() => localStorage.clear());
await pg.reload(); await pg.waitForTimeout(800);
const water = pg.locator('.f-card').first();
if (await water.getByRole('button', { name: 'Solve' }).count()) fail('water post still says Solve');
await water.getByRole('button', { name: 'Report' }).click();
await pg.waitForURL(/\/report\/seed-water/);
await pg.getByRole('heading', { name: 'WASAC Group' }).waitFor();
const letter = await pg.getByLabel('Letter', { exact: true }).inputValue();
if (!letter.includes('To: WASAC Group') || !letter.includes('Copy: The Executive Secretary, Gikondo Sector') || !letter.includes('11 people have confirmed')) fail('letter not built from the post: ' + letter.slice(0, 200));
await pg.getByText(/No answer by then\? Next: Gikondo Sector office, then Kicukiro District office/).waitFor();
if (!(await pg.getByRole('link', { name: /Official website/ }).getAttribute('href'))?.startsWith('https://')) fail('office link is not https');
await pg.getByLabel('Letter', { exact: true }).fill(letter + '\nCall me on 0788 123 456');
await pg.getByRole('alert').filter({ hasText: 'phone numbers' }).waitFor();
if (!(await pg.getByRole('button', { name: 'Copy letter' }).isDisabled())) fail('letter with a phone number can be copied');
await pg.getByRole('button', { name: 'Undo my edits' }).click();
await pg.getByRole('button', { name: 'Change office' }).click();
await pg.getByRole('dialog', { name: 'Choose office' }).getByRole('button', { name: /Sector office/ }).waitFor();
await pg.getByRole('dialog', { name: 'Choose office' }).getByRole('button', { name: /WASAC/ }).click();
await pg.getByRole('button', { name: 'Copy letter' }).click();
await pg.getByText('Marked as reported to WASAC Group').waitFor();
const clip = await pg.evaluate(() => navigator.clipboard.readText());
if (!clip.startsWith('To: WASAC Group')) fail('clipboard does not hold the letter');
await pg.goto(BASE + '/post/seed-water'); await pg.waitForTimeout(600);
await pg.locator('.f-card').first().getByText(/Reported to WASAC Group/).waitFor();
console.log('PASS: water -> Report -> letter to WASAC from the post -> phone refused -> Copy -> "Reported to WASAC Group"');

await pg.goto(BASE + '/post/seed-pitch'); await pg.waitForTimeout(600);
await pg.locator('.f-card').first().getByRole('button', { name: 'Invest', exact: true }).click();
await pg.waitForURL(/\/invest\/seed-pitch/);
await pg.getByText('5 of 5 asked said they would pay. No sales yet.').waitFor();
for (const h of ['The ask', 'The deal', 'What we know', 'Money, roughly', 'Risks', 'Ask before you pay', 'Pay in parts', 'Stay safe', 'Make an offer']) await pg.getByRole('heading', { name: h, exact: true }).waitFor();
await pg.getByText('Nobody has paid yet. Saying yes is not paying.').waitFor();
await pg.getByText("Founder's terms").waitFor();
await pg.getByText('About RWF 25,000 a month', { exact: false }).waitFor();
await pg.getByRole('button', { name: 'Money', exact: true }).click();
await pg.getByLabel(/About how much/).fill('50000');
await pg.getByLabel(/A short note/).fill('call 0788 123 456');
await pg.getByRole('button', { name: 'Save my offer' }).click();
await pg.getByRole('alert').filter({ hasText: 'phone numbers' }).waitFor();
await pg.getByLabel(/A short note/).fill('I can pay for paper for one month');
await pg.getByRole('button', { name: 'Save my offer' }).click();
await pg.getByText("Tornship's bot tells the founder").waitFor();
await pg.waitForFunction(() => JSON.parse(localStorage.getItem('echo:outbox') || '[]').some((m) => m.template === 'invest_offer' && m.text.includes('RWF 50,000')));
// The backer's record: one tap for what happened; the agreement appears once the founder says yes.
await pg.getByRole('heading', { name: 'Where it stands', exact: true }).waitFor();
if (await pg.getByRole('heading', { name: 'Agreement', exact: true }).count()) fail('agreement shown before the founder said yes');
await pg.getByRole('button', { name: 'Founder said yes', exact: true }).click();
await pg.getByRole('button', { name: 'Met in person', exact: true }).waitFor();
await pg.getByRole('heading', { name: 'Agreement', exact: true }).waitFor();
await pg.locator('.iv-doc').getByText(/6 equal monthly payments/).waitFor();
await pg.getByRole('button', { name: 'Copy', exact: true }).click();
const deal = await pg.evaluate(() => navigator.clipboard.readText());
if (!deal.startsWith('AGREEMENT TO BACK:') || !deal.includes('RWF 50,000')) fail('clipboard does not hold the agreement');
await pg.getByRole('button', { name: 'Ask Oasis' }).click();
await pg.getByRole('dialog').getByText(/does not hold or move money/).waitFor({ timeout: 15000 });
console.log('PASS: pitch -> Invest -> Oasis brief from the post (stage, facts, risks, questions, parts, safety) -> deal (loan, 6 months) -> phone refused -> offer saved -> founder said yes -> agreement copied -> Ask Oasis answers in context');

// A founder picks the deal when posting a pitch; the Invest page shows it as the founder's terms.
await pg.goto(BASE + '/new'); await pg.waitForTimeout(600);
if (await pg.getByText('Continue your draft?').count()) await pg.getByRole('button', { name: 'Start new' }).click();
await pg.getByRole('button', { name: 'Link', exact: true }).click();
await pg.getByLabel('Paste a link').fill('https://example.org/files/juice-plan.pdf');
await pg.locator('.pe-prev .dc').waitFor();
await pg.getByLabel('Title').fill('Fresh juice stand at Kimironko market');
await pg.getByRole('button', { name: 'Next' }).click();
await pg.waitForURL(/step=share/);
await pg.getByRole('button', { name: 'Invest', exact: true }).click();
await pg.getByLabel('How much to start, in RWF').fill('200000');
await pg.getByRole('group', { name: 'What does the backer get?' }).getByRole('button', { name: 'Share of sales' }).click();
await pg.getByLabel('Percent of monthly sales').fill('12');
await pg.getByRole('button', { name: 'Share pitch' }).click();
await pg.getByRole('button', { name: 'Skip', exact: true }).click(); // Get replies: asked once
await pg.waitForURL(/\/post\//);
await pg.goto(BASE + '/invest/' + pg.url().split('/post/')[1]); await pg.waitForTimeout(600);
await pg.getByText("Founder's terms").waitFor();
await pg.getByText(/gets 12% of each month's sales until RWF 300,000 is back/).waitFor();
console.log('PASS: post a pitch -> Share of sales 12% -> Invest shows the founder\'s terms in numbers');

await pg.goto(BASE + '/post/seed-print'); await pg.waitForTimeout(600);
const print = pg.locator('.f-card').first();
await print.getByRole('button', { name: 'Start' }).waitFor();
await print.getByRole('button', { name: 'More', exact: true }).click();
const ways = pg.getByRole('dialog', { name: 'Ways to act' });
await ways.getByRole('button', { name: /^Act/ }).click();
await pg.waitForURL(/\/solve\/seed-print/);
console.log('PASS: printing -> Start, More ways -> Act opens the plan');

await pg.evaluate(() => localStorage.setItem('echo:account', JSON.stringify({ id: 'a1', name: 'Gikondo office', org: 'Gikondo sector', roles: ['leader'], topics: [], verified: false, createdAt: 1 })));
await pg.goto(BASE + '/post/seed-water'); await pg.waitForTimeout(800);
const w2 = pg.locator('.f-card').first();
await w2.getByRole('button', { name: 'Respond' }).click();
await w2.getByRole('button', { name: 'On it', exact: true }).waitFor();
console.log('PASS: a leader sees Respond on a public problem -> On it');

if (errs.length) fail('page errors: ' + errs.join(' | '));
await b.close();
