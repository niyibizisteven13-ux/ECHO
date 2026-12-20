import { nextUp } from '@/help/flow';
import { loadHelp } from '@/help/store';
import { emit } from '@/lib/bus';
import { allProblems, evidenceFor, loadMe, loadMine } from '@/lib/problems';
import { loadAnalyses } from './analysis';
import type { IconName } from '@/ui/Icon';

/** One line in the contributor's notifications. Built from what is on this phone; nothing invented. */
export interface Note { id: string; icon: IconName; text: string; href: string; at: number }

const SEEN = 'echo:pro:seen';
export const loadSeen = (): number => { try { return Number(localStorage.getItem(SEEN) || 0); } catch { return 0; } };
export const markSeen = (now = Date.now()) => { try { localStorage.setItem(SEEN, String(now)); } catch { /* ignore */ } emit(); };

export function notes(me: { name: string } | null): Note[] {
  if (!me) return [];
  const out: Note[] = [];
  // Help requests waiting on me (paid help, practice mode).
  for (const r of loadHelp().filter((x) => x.helperId === 'me' && nextUp(x) === 'helper')) {
    out.push({ id: 'h' + r.id, icon: 'handshake', text: r.status === 'asked' ? `Set a price: ${r.title}` : `Paid, do the work: ${r.title}`, href: '/help/' + r.id, at: r.updated });
  }
  // My posts: me too counts and other contributors' analyses.
  for (const p of loadMine().filter((x) => x.source?.contributor)) {
    const e = evidenceFor(p, loadMe(p.id));
    if (e.affected > 0) out.push({ id: 'm' + p.id, icon: 'hand', text: `${e.affected} said me too: ${p.title}`, href: '/post/' + p.id, at: p.at });
    for (const a of loadAnalyses(p.id).filter((x) => x.by !== me.name)) out.push({ id: 'a' + p.id + a.by, icon: 'evidence', text: `${a.by} analysed: ${p.title}`, href: '/post/' + p.id, at: a.at });
  }
  // New questions to analyse (not links, not analysed by me).
  for (const p of allProblems().filter((x) => !x.sample && x.media?.kind !== 'embed' && !x.source?.contributor && !loadAnalyses(x.id).some((a) => a.by === me.name))) {
    out.push({ id: 'q' + p.id, icon: 'evidence', text: `New question${p.area ? ' in ' + p.area : ''}: ${p.title}`, href: '/contributors/desk/analyse', at: p.at });
  }
  return out.sort((a, b) => b.at - a.at).slice(0, 50);
}

export const unread = (me: { name: string } | null) => { const s = loadSeen(); return notes(me).filter((n) => n.at > s).length; };
