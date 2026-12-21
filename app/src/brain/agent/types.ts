/** What the Oasis agent reads and returns. Data still lives on the phone, so the app sends a small snapshot. */

export interface SnapPost {
  id: string;
  title: string;
  body: string;
  category: string;
  area: string;
  sample: boolean;
  metoo: number;
  /** What this person did on it, on this phone. */
  mine: { metoo: boolean; saved: boolean; solving: boolean };
}

/** A project's own counts, from the phone. */
export interface SnapNumbers { mode: 'business' | 'community'; yes: number; maybe: number; no: number; sales: number[]; price: number; cost: number; spent: number }

export interface SnapProject { id: string; title: string; pct: number; next: string; name?: string; numbers?: SnapNumbers }

export interface Snapshot {
  /** The screen the person has open, like "/post/seed-water". */
  screen: string;
  posts: SnapPost[];
  projects: SnapProject[];
  signedIn: boolean;
  /** What the person asked Oasis to remember (their own words, kept on the phone). */
  notes?: string[];
}

/** Changes need one tap from the person. Oasis only proposes them. */
export type ActionKind = 'open' | 'metoo' | 'save' | 'draft_post' | 'start_solve' | 'ask_helper' | 'record' | 'remember' | 'copy';

export interface Action {
  id: string;
  kind: ActionKind;
  /** Button text, a few words. */
  label: string;
  /** Route to open after the change (or the route to open). */
  route: string;
  postId?: string;
  /** For draft_post. */
  draft?: { text: string; area: string; topic: string };
  /** For record: what happened in the Solve path, to add to the project on this phone. */
  result?: { yes: number; maybe: number; no: number; sold: number; price: number };
  /** For remember: the note to keep on the phone. */
  note?: string;
  /** For copy: words the person pastes into their own WhatsApp. Tornship never sends them. */
  copy?: string;
}

/** A link back to what Oasis read, shown under the answer. Internal routes only. */
export interface Source { title: string; route: string }

export interface AgentTurn { role: 'user' | 'assistant'; text: string }

export interface AgentReply {
  text: string;
  /** Small ticks: what Oasis did (read, searched, planned). */
  did: string[];
  actions: Action[];
  sources: Source[];
  note: string;
  fallback?: boolean;
}

export type AgentResult = { ok: true; reply: AgentReply } | { ok: false; message: string };
