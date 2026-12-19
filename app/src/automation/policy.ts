/** Sending rules. Pure functions so they are easy to test. Kigali is UTC+2 all year (no daylight saving). */
const KIGALI_OFFSET_H = 2;
const HOUR = 3_600_000;
export const QUIET_START = 20; // 20:00
export const QUIET_END = 7; // 07:00

export const kigaliHour = (ms: number) => new Date(ms + KIGALI_OFFSET_H * HOUR).getUTCHours();

export const inQuietHours = (ms: number) => {
  const h = kigaliHour(ms);
  return h >= QUIET_START || h < QUIET_END;
};

/** Move a time forward to 07:00 Kigali if it falls in quiet hours. */
export function nextAllowed(ms: number): number {
  if (!inQuietHours(ms)) return ms;
  const local = new Date(ms + KIGALI_OFFSET_H * HOUR);
  const y = local.getUTCFullYear(), m = local.getUTCMonth(), d = local.getUTCDate();
  const nextDay = kigaliHour(ms) >= QUIET_START ? d + 1 : d;
  return Date.UTC(y, m, nextDay, QUIET_END - KIGALI_OFFSET_H, 0, 0);
}

/** At most one nudge per person per 24 hours. */
export const canNudge = (lastNudgeAt: number | undefined, now: number) => !lastNudgeAt || now - lastNudgeAt >= 24 * HOUR;

/** WhatsApp lets you send free text only within 24 hours of the person's last message. */
export const within24h = (lastInboundAt: number | undefined, now: number) => !!lastInboundAt && now - lastInboundAt < 24 * HOUR;

const STOP_WORDS = new Set(['stop', 'unsubscribe', 'cancel', 'sitisha', 'arreter', 'arrêter']);
export const isStop = (text: string) => STOP_WORDS.has(text.trim().toLowerCase().replace(/[.!]+$/, ''));

export const STOP_FOOTER = 'Reply STOP to end.';
export const HOURS = HOUR;
