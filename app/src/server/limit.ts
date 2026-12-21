/**
 * Abuse limits for Echo's API, checked in src/proxy.ts before any route runs.
 * Oasis answers cost money (Claude) and link previews call other sites, so each address gets a fair share.
 * Counters live in this server's memory: enough for one server; with several, move them to Postgres or Redis.
 */
export interface Rule { prefix: string; perMinute: number }

/** First match wins. Signed endpoints (WhatsApp, email, cron, unsubscribe) are not limited here: their signature is the gate. */
export const RULES: Rule[] = [
  { prefix: '/api/oasis/', perMinute: 20 },
  { prefix: '/api/mcp', perMinute: 60 },
  { prefix: '/api/embed', perMinute: 60 },
  { prefix: '/api/comments', perMinute: 60 },
  { prefix: '/api/admin/', perMinute: 10 },
];

/** Largest request body any limited route accepts. */
export const MAX_BODY = 64 * 1024;

export const ruleFor = (path: string) => RULES.find((r) => path.startsWith(r.prefix));

type Bucket = { tokens: number; at: number };
const buckets = new Map<string, Bucket>();

/** Token bucket: `perMinute` requests, refilled smoothly. Returns seconds to wait, or 0 when allowed. */
export function take(key: string, perMinute: number, now = Date.now()): number {
  const b = buckets.get(key) ?? { tokens: perMinute, at: now };
  b.tokens = Math.min(perMinute, b.tokens + ((now - b.at) / 60_000) * perMinute);
  b.at = now;
  if (b.tokens < 1) { buckets.set(key, b); return Math.ceil(((1 - b.tokens) * 60) / perMinute); }
  b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 50_000) for (const [k, v] of buckets) if (now - v.at > 120_000) buckets.delete(k);
  return 0;
}

/** The caller's address from the hosting proxy. Never shown or stored beyond this minute's counter. */
export function clientIp(h: Headers): string {
  return (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? 'local').trim().slice(0, 64);
}

export const _reset = () => buckets.clear();
