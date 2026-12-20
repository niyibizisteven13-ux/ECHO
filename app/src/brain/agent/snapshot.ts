import { plain } from '../safe';
import type { AgentTurn, SnapPost, SnapProject, Snapshot } from './types';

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
    return { id: id(p.id), title: plain(p.title, 160), pct: num(p.pct, 100), next: plain(p.next, 120) };
  }).filter((p) => p.id);
  const screen = String(s.screen ?? '/').slice(0, 100);
  return { screen: /^\/[A-Za-z0-9_\-/]*$/.test(screen) ? screen : '/', posts, projects, signedIn: !!s.signedIn };
}

export function readTurns(x: unknown): AgentTurn[] {
  return arr(x, 20).map((y) => {
    const t = rec(y);
    return { role: t.role === 'assistant' ? 'assistant' : 'user', text: String(t.text ?? '').slice(0, 1200) } as AgentTurn;
  });
}
