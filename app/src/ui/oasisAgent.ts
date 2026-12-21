'use client';
/**
 * The app side of the Oasis agent. Data still lives on this phone, so:
 * 1. snapshot(): what Oasis may read (posts, my Solve projects, the open screen). No phone numbers, no photos.
 * 2. runAction(): the change behind a button, run only when the person taps it.
 */
import { loadAccount } from '@/accounts/account';
import type { Action, Snapshot } from '@/brain/agent/types';
import { emptyDraft, loadDraft, saveDraft } from '@/lib/draft';
import { allProblems, evidenceFor, loadMe, saveMe, type Category } from '@/lib/problems';
import { stripPhones } from '@/brain/safe';
import { askFor } from '@/solve/dashboard';
import type { Pay, SolveState } from '@/solve/engine';
import { emit } from '@/lib/bus';
import { metooEvents, planned, record } from '@/automation/reach';
import { addNote, loadNotes } from '@/lib/oasisNotes';
import { problemModel } from '@/brain/model';

const solveOf = (id: string): SolveState | null => {
  try { return JSON.parse(localStorage.getItem('echo:solve:' + id) || 'null') as SolveState | null; } catch { return null; }
};

export function snapshot(screen: string): Snapshot {
  const list = allProblems();
  const posts = list.slice(0, 60).map((p) => {
    const m = loadMe(p.id);
    return {
      id: p.id, title: stripPhones(p.title), body: stripPhones(p.body ?? '').slice(0, 500), category: p.category ?? '', area: p.area ?? '',
      sample: !!p.sample, metoo: evidenceFor(p, m).affected, mine: { metoo: m.experienced, saved: m.saved, solving: !!solveOf(p.id) },
    };
  });
  const projects = list.flatMap((p) => {
    const s = solveOf(p.id);
    if (!s) return [];
    const pct = s.done ? 100 : Math.round((100 * (s.pi + 1)) / s.plan.length);
    const count = (k: Pay) => s.talks.filter((x) => x === k).length;
    const numbers = {
      mode: problemModel(p).mode,
      yes: count('yes'), maybe: count('maybe'), no: count('no'), sales: s.sales.slice(-200),
      price: s.venture.price, cost: s.venture.cost, spent: s.expenses.reduce((a, b) => a + b, 0),
    };
    return [{ id: p.id, title: stripPhones(p.title), pct, next: askFor(s).text, name: s.venture.name, numbers }];
  });
  return { screen, posts, projects, signedIn: !!loadAccount(), notes: loadNotes().map((n) => n.text) };
}

/** Do the change behind a button, then return where to go. Nothing here moves money or sends a message. */
export function runAction(a: Action): string {
  if (a.kind === 'metoo' && a.postId) {
    const m = loadMe(a.postId);
    if (!m.experienced) {
      saveMe(a.postId, { ...m, experienced: true });
      const p = allProblems().find((x) => x.id === a.postId);
      if (p && !planned(p.id, 'metoo_checkin')) record(metooEvents(p.id, p.title, Date.now()), p.title);
    }
  }
  if (a.kind === 'save' && a.postId) { const m = loadMe(a.postId); if (!m.saved) saveMe(a.postId, { ...m, saved: true }); }
  if (a.kind === 'record' && a.postId && a.result) {
    // Add what the person said happened to their Solve project on this phone. Echo still moves no money.
    const st = solveOf(a.postId);
    if (st) {
      const r = a.result;
      st.talks = [...st.talks, ...Array<Pay>(r.yes).fill('yes'), ...Array<Pay>(r.maybe).fill('maybe'), ...Array<Pay>(r.no).fill('no')];
      st.sales = [...st.sales, ...Array<number>(r.sold).fill(r.price || st.venture.price || 0)];
      try { localStorage.setItem('echo:solve:' + a.postId, JSON.stringify(st)); } catch { /* full */ }
      emit();
    }
  }
  if (a.kind === 'remember' && a.note) addNote(a.note, Date.now());
  if (a.kind === 'draft_post' && a.draft) {
    // Never write over a draft the person already started: keep their words and add Oasis's under them.
    const old = loadDraft();
    const base = old ?? emptyDraft();
    const text = old?.text.trim() ? `${old.text.trim()}\n\n${a.draft.text}` : a.draft.text;
    saveDraft({ ...base, at: Date.now(), step: 'share', mode: base.photo ? base.mode : 'text', text, area: base.area || a.draft.area, topic: base.topic || (a.draft.topic as Category | '') });
  }
  return a.route;
}
