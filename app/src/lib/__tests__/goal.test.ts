import { describe, expect, it } from 'vitest';
import { actionsFor, isPublicIssue, primaryAction } from '../actions';
import { badMentions, cleanMention, parseMentions } from '../mentions';
import { emptyDraft, loadDraft } from '../draft';
import type { StoredProblem } from '../problems';

const post = (o: Partial<StoredProblem>): StoredProblem => ({ id: 'x', at: 1, title: 'Sellers lose tomatoes before sunset', body: '', category: 'food', ...o });

describe("the poster's goal comes first", () => {
  it('puts the chosen way first and keeps the others', () => {
    expect(primaryAction(post({ goal: 'act' })).id).toBe('act');
    expect(primaryAction(post({ goal: 'report' })).id).toBe('report');
    expect(actionsFor(post({ goal: 'report' })).map((a) => a.id)).toEqual(['report', 'act']);
  });
  it('a Report goal makes it a public problem (letter, Report in Solve)', () => {
    expect(isPublicIssue(post({ goal: 'report' }))).toBe(true);
    expect(isPublicIssue(post({}))).toBe(false);
  });
  it('Invest only on a pitch', () => {
    expect(primaryAction(post({ goal: 'invest' })).id).not.toBe('invest');
    expect(primaryAction(post({ goal: 'invest', pitch: { ask: 0, uses: [], needs: ['skills'] } })).id).toBe('invest');
  });
  it('an office still sees Respond first on a public problem', () => {
    expect(actionsFor(post({ goal: 'act', title: 'No clean water on our street' }), ['leader']).map((a) => a.id)).toEqual(['respond', 'act', 'report']);
  });
  it('a goal never hides a challenge or an update', () => {
    expect(primaryAction(post({ goal: 'act', origin: 'update' })).id).toBe('follow');
    expect(primaryAction(post({ goal: 'report', origin: 'organization' })).id).toBe('join');
  });
  it('ignores a goal that is not one of the four', () => {
    expect(primaryAction(post({ goal: 'pay' as never })).id).toBe(primaryAction(post({})).id);
  });
});

describe('mentions', () => {
  it('cleans names and drops repeats, at most 5', () => {
    expect(parseMentions('@Kigali_Youth, @kigali_youth wasac')).toEqual(['Kigali_Youth', 'wasac']);
    expect(parseMentions('a1 b2 c3 d4 e5 f6 g7')).toHaveLength(5);
  });
  it('reads @names in the caption but never an email', () => {
    expect(parseMentions('', 'Water cut again @WASAC_Rw, write to me at aline@mail.rw')).toEqual(['WASAC_Rw']);
  });
  it('a phone number or an email is never a name', () => {
    expect(cleanMention('@0788123456')).toBeNull();
    expect(cleanMention('aline@mail.rw')).toBeNull();
    expect(cleanMention('@a')).toBeNull();
    expect(badMentions('@ok aline@mail.rw')).toEqual(['aline@mail.rw']);
  });
});

describe('the draft keeps the goal, tags and documents', () => {
  it('starts empty and fills old drafts', () => {
    expect(emptyDraft(1)).toMatchObject({ goal: '', mentions: '', docs: [] });
    const store = new Map<string, string>([['echo:draft:post', JSON.stringify({ v: 1, at: 1, text: 'Old draft words' })]]);
    const d = loadDraft({ getItem: (k) => store.get(k) ?? null, setItem: () => {}, removeItem: () => {} });
    expect(d).toMatchObject({ goal: '', mentions: '', docs: [] });
  });
});

describe('"+": the poster\'s own choice', () => {
  it('takes one or two words of letters and capitalises', async () => {
    const { cleanGoalText } = await import('../actions');
    expect(cleanGoalText('  volunteer ')).toBe('Volunteer');
    expect(cleanGoalText('Find  mentor')).toBe('Find mentor');
    expect(cleanGoalText('Call 0788123456')).toBeNull();
    expect(cleanGoalText('a@b.rw')).toBeNull();
    expect(cleanGoalText('one two three')).toBeNull();
    expect(cleanGoalText('x')).toBeNull();
    expect(cleanGoalText('Intwaro z\'amahoro'.slice(0, 16))).not.toBeNull();
  });
  it('puts the word on the button and works like Act', () => {
    const a = primaryAction(post({ goal: 'act', goalText: 'Volunteer' }));
    expect(a).toMatchObject({ id: 'act', label: 'Volunteer' });
    expect(primaryAction(post({ goal: 'report', goalText: 'Volunteer' })).label).toBe('Report');
    expect(primaryAction(post({ goal: 'act', goalText: 'https://x.co' })).label).toBe('Act');
  });
});
