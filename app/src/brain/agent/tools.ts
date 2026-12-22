import { playbookFor } from '../business';
/**
 * Oasis's tools: one for each thing a person can do in Echo.
 * Read tools run on the server over the snapshot the app sent. Change tools never change anything:
 * they become a button, and the change happens only when the person taps it (in the app, where the data lives).
 * There is no tool to pay, send a message or contact anyone: practice mode.
 */
import { buildKit, type JsonModel } from '../oasis';
import { plain } from '../safe';
import { improveProject, researchLines, researchQuestion, type Research } from '../research';
import type { ResearchModel } from '../video';
import { resultText } from './parse';
import { verdict } from './progress';
import { WRITE_KINDS, WRITE_LABEL, writeFor, type WriteKind } from './write';
import { safeRoute, screenFor, SCREENS, PLATFORM } from './platform';
import type { Action, ActionKind, SnapPost, Snapshot, Source } from './types';

export const TOPICS = ['transport', 'water', 'food', 'education', 'money', 'energy', 'work', 'other'] as const;

type Schema = { type: 'object'; properties: Record<string, unknown>; required: string[]; additionalProperties: false };
export interface ToolDef { name: string; description: string; input_schema: Schema; change: boolean }

const obj = (properties: Record<string, unknown>, required: string[] = []): Schema =>
  ({ type: 'object', properties, required, additionalProperties: false });
const postId = { type: 'string', description: 'The post id from find_posts or the snapshot.' };

export const TOOLS: ToolDef[] = [
  // Read: free, run now.
  { name: 'find_posts', change: false, description: 'Search problem posts in Tornship by words, topic or place. Returns up to 5 posts with id, title, place and how many said me too.',
    input_schema: obj({ query: { type: 'string', description: 'Words to look for. Empty lists the newest.' }, topic: { type: 'string', enum: ['', ...TOPICS] }, area: { type: 'string' } }, ['query', 'topic', 'area']) },
  { name: 'read_post', change: false, description: 'Read one post in full: words, place, topic, evidence, and what this person already did on it.',
    input_schema: obj({ post_id: postId }, ['post_id']) },
  { name: 'my_projects', change: false, description: 'List this person\'s Solve projects with progress and the one next step.',
    input_schema: obj({}) },
  { name: 'explain_echo', change: false, description: 'Explain a screen or rule of Tornship (posting, Solve, paid help, money, privacy, WhatsApp, accounts).',
    input_schema: obj({ topic: { type: 'string' } }, ['topic']) },
  { name: 'check_project', change: false, description: 'Check how one of the person\'s Solve projects is really going, from its own counts (test answers, sales, price, cost, money spent): where it stands, money so far, a warning if each sale loses money, and the one next step.',
    input_schema: obj({ post_id: postId }, ['post_id']) },
  { name: 'write_words', change: false, description: 'Write ready words for a post or project, fitted to its kind of business: test (ask 5 people), sell (to the ones who said yes), poster, followup, thanks. Returns the words and a Copy button; the person sends them from their own WhatsApp.',
    input_schema: obj({ post_id: postId, what: { type: 'string', enum: [...WRITE_KINDS] } }, ['post_id', 'what']) },
  { name: 'plan_problem', change: false, description: 'Build the Oasis plan for a post, fitted to its kind of business (food, farm, transport, learning, shop, service, information, health, community): who has it, cheapest fix, a name, a price guess, a 5-person test message and the first week.',
    input_schema: obj({ post_id: postId }, ['post_id']) },
  { name: 'research', change: false, description: 'Research a question on the web for Rwanda: who already sells or runs a fix and at what price, rules and permits, facts, what worked elsewhere, and one way to do better. Returns facts with https sources. Use only public words: never a person\'s name, phone or email.',
    input_schema: obj({ question: { type: 'string', description: 'Public words only, e.g. "price of a school lunch in Kigali".' } }, ['question']) },
  { name: 'improve_project', change: false, description: 'Make one of the person\'s Solve projects better: reads where it stands from its counts, researches what others do and charge, and returns the one change to make, with sources.',
    input_schema: obj({ post_id: postId }, ['post_id']) },
  // Change: become a button the person taps.
  { name: 'open_screen', change: true, description: 'Offer a button that opens a screen: /, /discover, /new, /solve, /you, /join, /login, /contributors, /post/<id>, /solve/<id>.',
    input_schema: obj({ route: { type: 'string' }, label: { type: 'string', description: 'Button text, 4 words or fewer.' } }, ['route', 'label']) },
  { name: 'me_too', change: true, description: 'Offer a button that adds this person\'s Me too to a post.', input_schema: obj({ post_id: postId }, ['post_id']) },
  { name: 'save_post', change: true, description: 'Offer a button that saves a post to their profile.', input_schema: obj({ post_id: postId }, ['post_id']) },
  { name: 'draft_post', change: true, description: 'Write a new problem post for the person and offer a button that opens it in Post, ready to check and share. Never include phone numbers or emails.',
    input_schema: obj({ text: { type: 'string', description: 'The post, first person, under 60 words.' }, area: { type: 'string' }, topic: { type: 'string', enum: ['', ...TOPICS] } }, ['text', 'area', 'topic']) },
  { name: 'start_solve', change: true, description: 'Offer a button that starts (or continues) the Solve path for a post.', input_schema: obj({ post_id: postId }, ['post_id']) },
  { name: 'record_result', change: true, description: 'When the person says what happened in their Solve project (for example "3 said yes, 1 no" or "sold 4 at 500"), offer a button that adds it to the project. Counts only from their words.',
    input_schema: obj({ post_id: postId, yes: { type: 'integer' }, maybe: { type: 'integer' }, no: { type: 'integer' }, sold: { type: 'integer' }, price: { type: 'integer', description: 'RWF each, 0 if not said.' } }, ['post_id', 'yes', 'maybe', 'no', 'sold', 'price']) },
  { name: 'remember', change: true, description: 'When the person tells you something about themselves worth keeping for next time (their budget, where they sell, their skills, their goal, what they tried), offer a button that keeps it on their phone. Their own words, under 140 characters. Never phone numbers, emails, health or money details of other people.',
    input_schema: obj({ note: { type: 'string' } }, ['note']) },
  { name: 'ask_helper', change: true, description: 'Offer a button that opens Pay a helper for a post (practice mode: no money moves).', input_schema: obj({ post_id: postId }, ['post_id']) },
];

export const isChange = (name: string) => TOOLS.find((t) => t.name === name)?.change ?? false;

/** What one tool call gave back: text for the model, plus ticks, buttons and sources for the person. */
export interface ToolOut { text: string; did?: string; action?: Action; sources?: Source[]; error?: boolean }

const words = (t: string) => (t.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
const short = (t: string, n = 40) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
const brief = (p: SnapPost) => ({ id: p.id, title: p.title, area: p.area, topic: p.category, metoo: p.metoo, sample: p.sample });

/** Plain keyword search: every word that matches adds a point; the title counts double. */
export function search(posts: SnapPost[], query: string, topic = '', area = ''): SnapPost[] {
  const q = words(query);
  const a = area.toLowerCase().trim();
  return posts
    .filter((p) => (!topic || p.category === topic) && (!a || p.area.toLowerCase().includes(a)))
    .map((p) => {
      const t = p.title.toLowerCase(), b = `${p.body} ${p.category} ${p.area}`.toLowerCase();
      const score = q.reduce((s, w) => s + (t.includes(w) ? 2 : 0) + (b.includes(w) ? 1 : 0), 0);
      return { p, score };
    })
    .filter((x) => !q.length || x.score > 0)
    .sort((x, y) => y.score - x.score || y.p.metoo - x.p.metoo)
    .slice(0, 5)
    .map((x) => x.p);
}

let seq = 0;
const act = (kind: ActionKind, label: string, route: string, extra: Partial<Action> = {}): Action =>
  ({ id: `a${Date.now().toString(36)}${(seq++).toString(36)}`, kind, label: short(label, 32), route, ...extra });

const webSources = (r: Research): Source[] => r.sources.slice(0, 3).map((x) => ({ title: x.title, route: x.url }));
const researchOut = (r: Research) => ({ facts: researchLines(r, 6), better: r.better, web: !r.fallback, note: r.fallback ? 'No web research right now; this is advice from the playbook.' : undefined });

/** Run one tool. Never throws: a bad call comes back as an error the model can read. */
export async function runTool(name: string, input: Record<string, unknown>, snap: Snapshot, model: JsonModel | null, research: ResearchModel | null = null): Promise<ToolOut> {
  const s = (k: string, n = 200) => plain(input[k], n).trim();
  const post = (id: string) => snap.posts.find((p) => p.id === id);
  const needPost = (): SnapPost | ToolOut => post(s('post_id', 60)) ?? { text: 'No post with that id. Use find_posts first.', error: true };
  const src = (p: SnapPost): Source => ({ title: p.title, route: `/post/${p.id}` });

  switch (name) {
    case 'find_posts': {
      const found = search(snap.posts, s('query'), s('topic', 20), s('area', 60));
      return { text: JSON.stringify(found.map(brief)), did: found.length ? `Found ${found.length} post${found.length > 1 ? 's' : ''}` : 'Searched posts', sources: found.slice(0, 3).map(src) };
    }
    case 'read_post': {
      const p = needPost(); if (!('id' in p)) return p;
      return { text: JSON.stringify(p), did: `Read “${short(p.title, 28)}”`, sources: [src(p)] };
    }
    case 'my_projects':
      return { text: JSON.stringify(snap.projects), did: snap.projects.length ? `Checked ${snap.projects.length} project${snap.projects.length > 1 ? 's' : ''}` : 'Checked your projects' };
    case 'explain_echo': {
      const t = s('topic', 80).toLowerCase();
      const sc = SCREENS.find((x) => x.words.some((w) => t.includes(w)));
      return { text: sc ? `${sc.name} (${sc.route}): ${sc.what}\n\n${PLATFORM}` : PLATFORM, did: 'Checked how Tornship works' };
    }
    case 'check_project': {
      const id = s('post_id', 60);
      const pr = snap.projects.find((x) => x.id === id);
      if (!pr) return { text: 'No Solve project with that id. Use my_projects first.', error: true };
      if (!pr.numbers) return { text: JSON.stringify({ title: pr.title, pct: pr.pct, next: pr.next }), did: `Checked “${short(pr.title, 28)}”` };
      const v = verdict(pr.numbers);
      return { text: JSON.stringify({ title: pr.title, counts: pr.numbers, ...v }), did: `Checked the numbers of “${short(pr.title, 24)}”`, sources: [{ title: pr.title, route: `/solve/${pr.id}` }] };
    }
    case 'research': {
      const r = await researchQuestion(s('question', 300), research);
      if (!r) return { text: 'Use public words only: no names, phone numbers or emails.', error: true };
      return { text: JSON.stringify(researchOut(r)), did: r.fallback ? 'Checked the playbook' : `Researched ${r.sources.length} source${r.sources.length === 1 ? '' : 's'}`, sources: webSources(r) };
    }
    case 'improve_project': {
      const id = s('post_id', 60);
      const pr = snap.projects.find((x) => x.id === id);
      const p = post(id);
      if (!pr && !p) return { text: 'No Solve project with that id. Use my_projects first.', error: true };
      const { verdict: v, research: r } = await improveProject({ title: pr?.title ?? p!.title, area: p?.area, topic: p?.category, numbers: pr?.numbers }, research);
      return { text: JSON.stringify({ where: v?.line, next: v?.next, warn: v?.warn, ...researchOut(r) }), did: r.fallback ? 'Looked for a better way' : 'Researched a better way', sources: webSources(r) };
    }
    case 'write_words': {
      const id = s('post_id', 60);
      const p = post(id);
      const pr = snap.projects.find((x) => x.id === id);
      if (!p && !pr) return { text: 'No post with that id. Use find_posts first.', error: true };
      const what = ((WRITE_KINDS as readonly string[]).includes(s('what', 20)) ? s('what', 20) : 'test') as WriteKind;
      const community = pr?.numbers ? pr.numbers.mode === 'community' : false;
      const words = writeFor({ title: p?.title ?? pr!.title, body: p?.body, category: p?.category, name: pr?.name, price: pr?.numbers?.price }, what, community);
      return { text: words, did: `Wrote the ${WRITE_LABEL[what].toLowerCase()}`, action: act('copy', `Copy ${WRITE_LABEL[what].toLowerCase()}`, '', { copy: words }) };
    }
    case 'remember': {
      const note = s('note', 140).replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '').trim();
      if (note.length < 3) return { text: 'Nothing to remember.', error: true };
      if ((snap.notes ?? []).some((n) => n.toLowerCase() === note.toLowerCase())) return { text: 'Already remembered.' };
      return { text: 'Shown as a button. Kept on the phone only when the person taps it.', did: 'Offered to remember', action: act('remember', 'Remember this', '', { note }) };
    }
    case 'plan_problem': {
      const p = needPost(); if (!('id' in p)) return p;
      // Only the public title, words, topic and place go to the model.
      const kit = await buildKit({ title: p.title, body: p.body, category: p.category, area: p.area }, model);
      const b = playbookFor(p);
      return { text: JSON.stringify({ ...kit, business: { kind: b.kind, unit: b.unit, firstCustomers: b.where, build: b.build, count: b.count } }), did: 'Built a plan', sources: [src(p)] };
    }
    case 'open_screen': {
      const route = safeRoute(input.route);
      if (!route) return { text: 'That screen does not exist.', error: true };
      return { text: 'Shown as a button. Not opened until the person taps it.', action: act('open', s('label', 40) || screenFor(route)?.name || 'Open', route) };
    }
    case 'me_too': case 'save_post': case 'start_solve': case 'ask_helper': {
      const p = needPost(); if (!('id' in p)) return p;
      const [kind, label, route]: [ActionKind, string, string] =
        name === 'me_too' ? ['metoo', 'Me too', `/post/${p.id}`]
        : name === 'save_post' ? ['save', 'Save post', `/post/${p.id}`]
        : name === 'start_solve' ? ['start_solve', p.mine.solving ? 'Continue Solve' : 'Start Solve', `/solve/${p.id}`]
        : ['ask_helper', 'Pay a helper', `/help/ask/${p.id}`];
      if (kind === 'metoo' && p.mine.metoo) return { text: 'They already said me too on this post.' };
      if (kind === 'save' && p.mine.saved) return { text: 'It is already saved.' };
      return { text: 'Shown as a button. Nothing changes until the person taps it.', action: act(kind, label, route, { postId: p.id }), sources: [src(p)] };
    }
    case 'record_result': {
      const p = needPost(); if (!('id' in p)) return p;
      const n = (k: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(input[k]) || 0)));
      const result = { yes: n('yes', 50), maybe: n('maybe', 50), no: n('no', 50), sold: n('sold', 200), price: n('price', 10_000_000) };
      if (!result.yes && !result.maybe && !result.no && !result.sold) return { text: 'Nothing to record.', error: true };
      const parts = resultText(result);
      return { text: 'Shown as a button. Nothing is added until the person taps it.', did: `Counted: ${parts}`, action: act('record', 'Add to project', `/solve/${p.id}`, { postId: p.id, result }), sources: [src(p)] };
    }
    case 'draft_post': {
      const text = s('text', 500);
      if (text.length < 8) return { text: 'Write a longer post.', error: true };
      const topic = (TOPICS as readonly string[]).includes(s('topic', 20)) ? s('topic', 20) : '';
      return { text: 'Draft ready. Shown as a button that opens it in Post; the person checks it and taps Share.', did: 'Wrote a draft post',
        action: act('draft_post', 'Open draft', '/new?step=share', { draft: { text, area: s('area', 60), topic } }) };
    }
    default:
      return { text: `Unknown tool ${name}.`, error: true };
  }
}
