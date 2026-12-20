/**
 * YouTube Data API allowance (checked Dec 20 2026: 10,000 units a day per project, free; commentThreads.list and
 * videos.list cost 1 unit each; resets at midnight Pacific). Echo stops calling it a little before the limit, so
 * the app never gets errors at the end of a busy day: it falls back to the platform's oEmbed.
 * Counted in this server's memory: enough for one server; with several, give each a share with YOUTUBE_DAILY_UNITS.
 */
const day = (now: number) => new Date(now - 8 * 3600e3).toISOString().slice(0, 10); // Pacific day, near enough
let used = { day: '', units: 0 };

export function youTubeBudget(env: Record<string, string | undefined> = process.env) {
  return Math.max(0, Number(env.YOUTUBE_DAILY_UNITS) || 9000);
}

/** Take `units` from today's allowance. False when the day's budget is spent (do not call YouTube). */
export function spendYouTube(units: number, env: Record<string, string | undefined> = process.env, now = Date.now()): boolean {
  const d = day(now);
  if (used.day !== d) used = { day: d, units: 0 };
  if (used.units + units > youTubeBudget(env)) return false;
  used.units += units;
  return true;
}

export const youTubeUsed = () => ({ ...used });
export const resetYouTube = () => { used = { day: '', units: 0 }; };
