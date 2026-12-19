import { hasPhone } from '@/lib/privacy';
import { CATEGORIES, type Category } from '@/lib/problems';
import { kindInfo, type Account, type AccountKind } from './types';

export interface AccountInput { kind: AccountKind; name: string; org?: string; area?: string; topics?: string[] }
export type AccountResult = { ok: true; account: Account } | { ok: false; field: 'name' | 'org' | 'area'; message: string };

const clean = (s?: string) => (s ?? '').replace(/\s+/g, ' ').trim();
const CATS = new Set(CATEGORIES.map((c) => c.id));

/** Check and build an account. No phone numbers anywhere; organization required where it matters. */
export function makeAccount(i: AccountInput, now = Date.now()): AccountResult {
  const k = kindInfo(i.kind);
  const name = clean(i.name), org = clean(i.org), area = clean(i.area);
  if (name.length < 2 || name.length > 40) return { ok: false, field: 'name', message: 'Name: 2 to 40 letters.' };
  if (hasPhone(name) || hasPhone(org) || hasPhone(area)) return { ok: false, field: hasPhone(name) ? 'name' : hasPhone(org) ? 'org' : 'area', message: 'No phone numbers.' };
  if (k.orgRequired && org.length < 2) return { ok: false, field: 'org', message: `${k.org} is needed.` };
  if (org.length > 80) return { ok: false, field: 'org', message: 'Shorter, please.' };
  if (area.length > 60) return { ok: false, field: 'area', message: 'Shorter, please.' };
  const topics = [...new Set((i.topics ?? []).filter((t): t is Category => CATS.has(t as Category)))].slice(0, 8);
  return {
    ok: true,
    account: { id: 'a' + now.toString(36), kind: k.id, name, org: k.org ? org || undefined : undefined, area: area || undefined, topics, verified: false, createdAt: now },
  };
}

/** Posts that match what the account follows: its topics, or its area. */
export function follows(a: Account | null, p: { category?: string; area?: string }): boolean {
  if (!a) return false;
  const area = a.area?.toLowerCase();
  return (a.topics as string[]).includes(p.category ?? '') || (!!area && !!p.area && p.area.toLowerCase().includes(area));
}

/* ---------- on this phone (until login is connected) ---------- */
const KEY = 'echo:account';
export function loadAccount(): Account | null {
  try { const a = JSON.parse(localStorage.getItem(KEY) || 'null') as Account | null; return a ? { ...a, verified: false } : null; } catch { return null; }
}
export function saveAccount(a: Account | null) {
  try { if (a) localStorage.setItem(KEY, JSON.stringify({ ...a, verified: false })); else localStorage.removeItem(KEY); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ }
}

/** "We're on it" marks from organizations, leaders and businesses. */
export interface Adoption { by: string; kind: AccountKind; verified: boolean; at: number }
const AKEY = (id: string) => `echo:adopt:${id}`;
export function loadAdoptions(id: string): Adoption[] {
  try { return JSON.parse(localStorage.getItem(AKEY(id)) || '[]') as Adoption[]; } catch { return []; }
}
export function toggleAdopt(id: string, a: Account, now = Date.now()) {
  const list = loadAdoptions(id);
  const by = a.org || a.name;
  const next = list.some((x) => x.by === by) ? list.filter((x) => x.by !== by) : [...list, { by, kind: a.kind, verified: a.verified, at: now }];
  try { localStorage.setItem(AKEY(id), JSON.stringify(next)); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ }
}
