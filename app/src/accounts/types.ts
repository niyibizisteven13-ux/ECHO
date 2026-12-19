import type { Origin } from '@/evidence/types';
import type { Category } from '@/lib/problems';

/**
 * One general account for everyone. In the bio a person can add what they also are:
 * journalist, researcher, organization, local leader, business, helper. Each adds a tool.
 * A role never gives write access on the server (see supabase/migrations).
 */
export type Role = 'journalist' | 'researcher' | 'organization' | 'leader' | 'business' | 'helper';

/** The extra tool a role adds on every post. */
export type CardTool = 'story' | 'adopt';

export interface RoleInfo {
  id: Role;
  /** Emoji key; drawn as a line icon. */
  icon: string;
  label: string;
  /** Label for the organization field, when the role has one. */
  org?: string;
  tool?: CardTool;
  origin: Origin;
}

export const ROLES: RoleInfo[] = [
  { id: 'journalist', icon: '📰', label: 'Journalist', org: 'Media outlet', tool: 'story', origin: 'journalism' },
  { id: 'researcher', icon: '🔬', label: 'Researcher', org: 'University or lab', tool: 'story', origin: 'research' },
  { id: 'organization', icon: '🏢', label: 'Organization', org: 'Organization', tool: 'adopt', origin: 'organization' },
  { id: 'leader', icon: '🏛️', label: 'Leader', org: 'Office', tool: 'adopt', origin: 'organization' },
  { id: 'business', icon: '💼', label: 'Business', org: 'Business', tool: 'adopt', origin: 'organization' },
  { id: 'helper', icon: '🙌', label: 'Helper', origin: 'direct' },
];
export const roleInfo = (r: Role) => ROLES.find((x) => x.id === r)!;

export interface Account {
  id: string;
  /** The login user id, when signed in. */
  userId?: string;
  name: string;
  bio?: string;
  roles: Role[];
  /** Outlet, organization, office or business, when a role needs one. */
  org?: string;
  area?: string;
  topics: Category[];
  /** Set only by an Echo reviewer on the server. Always false on this phone. */
  verified: boolean;
  createdAt: number;
}

/** Tools the account's roles add. */
export const toolsOf = (a: Account | null): Set<CardTool> => new Set((a?.roles ?? []).map((r) => roleInfo(r).tool).filter((t): t is CardTool => !!t));
/** Roles that need an organization name. */
export const needsOrg = (roles: Role[]) => roles.some((r) => !!roleInfo(r).org);
/** Name shown on posts made with credit: the organization if there is one. */
export const creditName = (a: Account) => a.org || a.name;
/** The origin of a post made with credit: the first role that has one. */
export const creditOrigin = (a: Account): Origin => (a.roles.map((r) => roleInfo(r).origin).find((o) => o !== 'direct') ?? 'direct');
