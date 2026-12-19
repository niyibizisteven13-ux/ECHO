import type { Origin } from '@/evidence/types';
import type { Category } from '@/lib/problems';

/** Who someone is on Echo. Says what tools they get; it does not give write access by itself (see supabase/migrations). */
export type AccountKind = 'person' | 'journalist' | 'researcher' | 'organization' | 'leader' | 'business' | 'helper';

/** The extra tool each kind gets on every post. */
export type CardTool = 'story' | 'adopt' | null;

export interface KindInfo {
  id: AccountKind;
  emoji: string;
  label: string;
  /** What they get, in a few words. */
  gets: string;
  /** Label for the organization field, when the kind has one. */
  org?: string;
  orgRequired?: boolean;
  tool: CardTool;
  /** The origin a post gets when they post with their name. */
  origin: Origin;
}

export const KINDS: KindInfo[] = [
  { id: 'person', emoji: '🙋', label: 'Person', gets: 'Post problems, say me too', tool: null, origin: 'direct' },
  { id: 'journalist', emoji: '📰', label: 'Journalist', gets: 'Stories with proof', org: 'Media outlet', orgRequired: true, tool: 'story', origin: 'journalism' },
  { id: 'researcher', emoji: '🔬', label: 'Researcher', gets: 'Cite and export data', org: 'University or lab', tool: 'story', origin: 'research' },
  { id: 'organization', emoji: '🏢', label: 'Organization', gets: 'Take on problems', org: 'Organization name', orgRequired: true, tool: 'adopt', origin: 'organization' },
  { id: 'leader', emoji: '🏛️', label: 'Local leader', gets: 'See your area, act', org: 'Office, e.g. Gikondo sector', orgRequired: true, tool: 'adopt', origin: 'organization' },
  { id: 'business', emoji: '💼', label: 'Business', gets: 'Find problems to solve', org: 'Business name', orgRequired: true, tool: 'adopt', origin: 'organization' },
  { id: 'helper', emoji: '🙌', label: 'Helper', gets: 'Join teams with your skill', tool: null, origin: 'direct' },
];
export const kindInfo = (k: AccountKind) => KINDS.find((x) => x.id === k) ?? KINDS[0];

export interface Account {
  id: string;
  kind: AccountKind;
  name: string;
  org?: string;
  area?: string;
  topics: Category[];
  /** Set only by an Echo reviewer on the server. Always false on this phone. */
  verified: boolean;
  createdAt: number;
}

/** Name shown on posts made with credit: the organization if there is one. */
export const creditName = (a: Account) => a.org || a.name;
