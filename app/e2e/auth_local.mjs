// Real sign-in test against the local Supabase Auth stack (see docs/LOGIN.md).
// Needs: scripts/local/start.sh running, and the app built with NEXT_PUBLIC_SUPABASE_URL and
// NEXT_PUBLIC_SUPABASE_ANON_KEY, started on :3111. Then: npm run e2e:auth
import { createRequire } from 'node:module';
import { readFileSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3111';
const MAIL = fileURLToPath(new URL('../../scripts/local/mail/', import.meta.url));
const email = `tester${Date.now().toString(36).replace(/[0-9]/g, (d) => "abcdefghij"[d])}@example.org`;
const box = MAIL + email + '.eml';
if (existsSync(box)) rmSync(box);

const fail = (m) => { console.log('FAIL: ' + m); process.exit(1); };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });

await pg.goto(BASE + '/login');
await pg.waitForTimeout(900);
await pg.getByRole('textbox').fill(email);
await pg.getByRole('button', { name: 'Send code' }).click();
let code = '';
for (let i = 0; i < 40 && !code; i++) {
  await pg.waitForTimeout(250);
  if (existsSync(box)) code = (readFileSync(box, 'utf8').match(/\b(\d{6})\b/) || [])[1] || '';
}
if (!code) fail('no code email arrived');
await pg.getByText('Enter code').waitFor();
await pg.getByRole('textbox').fill(code);
await pg.waitForURL(/\/join/, { timeout: 15000 }).catch(async () => fail('did not reach /join after the code: ' + pg.url() + ' | ' + (await pg.locator('main').innerText()).replace(/\n+/g, ' / ')));
console.log('PASS: email -> 6-digit code -> signed in -> new account goes to /join');

await pg.getByRole('textbox').fill('Aline');
await pg.getByRole('button', { name: /Next/ }).click();
await pg.getByRole('button', { name: 'Done' }).click();
await pg.goto(BASE + '/you');
await pg.getByText('Aline').first().waitFor();
const sess = await pg.evaluate(() => !!localStorage.getItem('echo:auth'));
const acc = await pg.evaluate(() => JSON.parse(localStorage.getItem('echo:account') || 'null'));
if (!sess) fail('no saved session');
if (!acc?.userId) fail('account not linked to the user id');
console.log('PASS: profile made after sign-in is linked to the account (' + acc.userId.slice(0, 8) + '…)');

await pg.getByRole('button', { name: 'Settings and privacy' }).click().catch(() => {});
await pg.getByText(/Signed in/).waitFor({ timeout: 5000 }).catch(() => fail('no "Signed in" row'));
await pg.getByRole('button', { name: 'Sign out' }).click();
await pg.waitForTimeout(500);
if (await pg.evaluate(() => !!localStorage.getItem('echo:auth'))) fail('session kept after sign out');
console.log('PASS: sign out clears the session');
await b.close();
