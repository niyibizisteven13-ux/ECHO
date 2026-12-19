/** Where a post came from. Every post shows its origin. */
export type Origin = 'direct' | 'community' | 'social' | 'journalism' | 'research' | 'organization' | 'update';

export type Frequency = 'daily' | 'weekly' | 'monthly' | 'rare' | 'unknown';

/** What Echo knows about a problem. Counts come from confirmed people, never from likes or views. */
export interface Evidence {
  /** People who said "this happens to me". */
  affected: number;
  /** Completed customer interviews. */
  interviews: number;
  /** Of those asked, how many would test a solution / would pay. */
  wouldTest: number;
  wouldPay: number;
  frequency: Frequency;
  /** What people do today, in their words. */
  alternative?: string;
  /** True only when the loss was checked, not just reported. */
  lossVerified: boolean;
  /** Number of independent sources attached. */
  sources: number;
  /** Open corrections from readers. */
  corrections: number;
}

export interface SolutionEvidence {
  asked: number;
  yes: number;
  orders: number;
  paid: number;
  repeat: number;
}

export const emptyEvidence = (): Evidence => ({ affected: 0, interviews: 0, wouldTest: 0, wouldPay: 0, frequency: 'unknown', lossVerified: false, sources: 0, corrections: 0 });
export const emptySolution = (): SolutionEvidence => ({ asked: 0, yes: 0, orders: 0, paid: 0, repeat: 0 });
