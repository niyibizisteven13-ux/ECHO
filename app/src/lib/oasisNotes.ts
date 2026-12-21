/**
 * What Oasis remembers about this person: short notes they asked it to keep ("I have 50,000 RWF to start",
 * "I sell in Huye market"). Kept on this phone only, sent with each question, shown and erasable in
 * Settings > Oasis memory. Phone numbers and emails are never kept.
 */
import { stripPhones } from '@/brain/safe';
import { emit } from './bus';

export const NOTES_KEY = 'echo:oasis:notes';
export const MAX_NOTES = 12;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

export interface Note { text: string; at: number }

export const cleanNote = (t: string) => stripPhones(String(t ?? '').replace(EMAIL, '')).replace(/\s+/g, ' ').trim().slice(0, 140);

export function loadNotes(): Note[] {
  try {
    const v = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]') as unknown;
    return Array.isArray(v) ? v.filter((n): n is Note => !!n && typeof (n as Note).text === 'string').slice(0, MAX_NOTES) : [];
  } catch { return []; }
}

function save(list: Note[]) {
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(list.slice(0, MAX_NOTES))); } catch { /* full */ }
  emit();
}

/** Newest first. The same note twice is kept once; past the limit the oldest goes. */
export function addNote(text: string, now: number): boolean {
  const t = cleanNote(text);
  if (t.length < 3) return false;
  const rest = loadNotes().filter((n) => n.text.toLowerCase() !== t.toLowerCase());
  save([{ text: t, at: now }, ...rest]);
  return true;
}

export const forgetNote = (at: number) => save(loadNotes().filter((n) => n.at !== at));
export const forgetAll = () => save([]);
