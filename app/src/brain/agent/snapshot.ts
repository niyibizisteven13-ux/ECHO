import { plain } from '../safe';
import type { AgentTurn, SnapNumbers, SnapPost, SnapProject, Snapshot } from './types';

const arr = (x: unknown, n: number): unknown[] => (Array.isArray(x) ? x.slice(0, n) : []);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const id = (x: unknown) => String(x ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
const num = (x: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));

/** Read and size-limit what the app sent. Phone numbers are stripped from every text. */
export function readSnapshot(x: unknown): Snapshot {
  const s = rec(x);
  const posts: SnapPost[] = arr(s.posts, 60).map((y) => {
    const p = rec(y), m = rec(p.mine);
    return {
      id: id(p.id), title: plain(p.title, 160), body: plain(p.body, 500), category: plain(p.category, 20), area: plain(p.area, 60),
      sample: !!p.sample, metoo: num(p.metoo, 1_000_000), mine: { metoo: !!m.metoo, saved: !!m.saved, solving: !!m.solving },
    };
  }).filter((p) => p.id && p.title);
  const projects: SnapProject[] = arr(s.projects, 20).map((y) => {
    const p = rec(y);
    const n = rec(p.numbers);
    const numbers: SnapNumbers | undefined = p.numbers ? {
      mode: n.mode === 'community' ? 'community' : 'business',
      yes: num(n.yes, 500), maybe: num(n.maybe, 500), no: num(n.no, 500),
      sales: arr(n.sales, 500).map((x) => num(x, 10_000_000)), price: num(n.price, 10_000_000), cost: num(n.cost, 10_000_000), spent: num(n.spent, 100_000_000),
    } : undefined;
    return { id: id(p.id), title: plain(p.title, 160), pct: num(p.pct, 100), next: plain(p.next, 120), name: plain(p.name, 30) || undefined, numbers };
  }).filter((p) => p.id);
  const screen = String(s.screen ?? '/').slice(0, 100);
  // Notes are the person's own words: kept short, phones stripped, and treated as data in the prompt.
  const notes = arr(s.notes, 12).map((x) => plain(x, 140).replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '').replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 3);
  return { screen: /^\/[A-Za-z0-9_\-/]*$/.test(screen) ? screen : '/', posts, projects, signedIn: !!s.signedIn, notes };
}

export function readTurns(x: unknown): AgentTurn[] {
  return arr(x, 20).map((y) => {
    const t = rec(y);
    return { role: t.role === 'assistant' ? 'assistant' : 'user', text: String(t.text ?? '').slice(0, 1200) } as AgentTurn;
  });
}
