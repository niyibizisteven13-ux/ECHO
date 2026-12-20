import type { OfficeId } from './officials';

/** When to follow up on a report: two weeks after it was sent. */
export const followUpAt = (at: number) => at + 14 * 864e5;

/** A record, on this phone, that the person sent a report: shown on the post as "Reported to ...". */
export interface SentReport { office: OfficeId; name?: string; at: number }
export const reportsKey = (id: string) => `echo:reported:${id}`;

export function loadReports(id: string): SentReport[] {
  try { const v = JSON.parse(localStorage.getItem(reportsKey(id)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

