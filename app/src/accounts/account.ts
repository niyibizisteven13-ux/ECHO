import { hasPhone } from '@/lib/privacy';
import { CATEGORIES, type Category } from '@/lib/problems';
import { needsOrg, ROLES, type Account, type Role } from './types';

export interface AccountInput { name: string; bio?: string; roles?: Role[]; org?: string; area?: string; topics?: string[] }
export type AccountResult = { ok: true; account: Account } | { ok: false; field: 'name' | 'bio' | 'org' | 'area'; message: string };

const clean = (s?: string) => (s ?? '').replace(/\s+/g, ' ').trim();
const CATS = new Set(CATEGORIES.map((c) => c.id));
const ROLE_IDS = new Set(ROLES.map((r) => r.id));

/** Check and build an account. No phone numbers anywhere; an organization name when a role needs one. */
export function makeAccount(i: AccountInput, now = Date.now(), id?: string): AccountResult {
  const name = clean(i.name), bio = clean(i.bio), org = clean(i.org), area = clean(i.area);
  const roles = [...new Set((i.roles ?? []).filter((r) => ROLE_IDS.has(r)))];
  if (name.length < 2 || name.length > 40) return { ok: false, field: 'name', message: 'Name: 2 to 40 letters.' };
  for (const [f, v] of [['name', name], ['bio', bio], ['org', org], ['area', area]] as const) if (hasPhone(v)) return { ok: false, field: f, message: 'No phone numbers.' };
  if (bio.length > 150) return { ok: false, field: 'bio', message: 'Bio: 150 letters max.' };
  if (needsOrg(roles) && org.length < 2) return { ok: false, field: 'org', message: 'Add the organization name.' };
  if (org.length > 80) return { ok: false, field: 'org', message: 'Shorter, please.' };
  if (area.length > 60) return { ok: false, field: 'area', message: 'Shorter, please.' };
  const topics = [...new Set((i.topics ?? []).filter((t): t is Category => CATS.has(t as Category)))].slice(0, 8);
  return {
    ok: true,
    account: { id: id ?? 'a' + now.toString(36), name, bio: bio || undefined, roles, org: needsOrg(roles) ? org : undefined, area: area || undefined, topics, verified: false, createdAt: now },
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
  try { const a = JSON.parse(localStorage.getItem(KEY) || 'null') as (Account & { kind?: string }) | null;
    if (!a) return null;
    // Older phones saved one kind; it becomes a role.
    const roles = a.roles ?? (a.kind && a.kind !== 'person' ? [a.kind as Account['roles'][number]] : []);
    return { ...a, roles, topics: a.topics ?? [], verified: !!a.userId && !!a.verified }; } catch { return null; }
}
export function saveAccount(a: Account | null) {
  try { if (a) localStorage.setItem(KEY, JSON.stringify({ ...a, verified: !!a.userId && a.verified })); else localStorage.removeItem(KEY); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ }
}

/** "We're on it" marks from organizations, leaders and businesses. */
export interface Adoption { by: string; verified: boolean; at: number }
const AKEY = (id: string) => `echo:adopt:${id}`;
export function loadAdoptions(id: string): Adoption[] {
  try { return JSON.parse(localStorage.getItem(AKEY(id)) || '[]') as Adoption[]; } catch { return []; }
}
export function toggleAdopt(id: string, a: Account, now = Date.now()) {
  const list = loadAdoptions(id);
  const by = a.org || a.name;
  const next = list.some((x) => x.by === by) ? list.filter((x) => x.by !== by) : [...list, { by, verified: a.verified, at: now }];
  try { localStorage.setItem(AKEY(id), JSON.stringify(next)); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ }
}
