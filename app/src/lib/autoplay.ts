/**
 * Autoplay of video previews in the feed. Saves data by default: never on Data Saver, slow networks or
 * "reduce motion"; the person can choose Always, Wi-Fi only or Off in Settings.
 */
import { emit } from './bus';

export type AutoplayPref = 'auto' | 'wifi' | 'off';
const KEY = 'echo:autoplay';
export const AUTOPLAY_LABEL: Record<AutoplayPref, string> = { auto: 'On (not on slow data)', wifi: 'Wi-Fi only', off: 'Off' };

export function loadAutoplay(): AutoplayPref {
  try { const v = localStorage.getItem(KEY); return v === 'wifi' || v === 'off' ? v : 'auto'; } catch { return 'auto'; }
}
export function saveAutoplay(v: AutoplayPref) { try { localStorage.setItem(KEY, v); } catch { /* ignore */ } emit(); }
export const nextAutoplay = (v: AutoplayPref): AutoplayPref => (v === 'auto' ? 'wifi' : v === 'wifi' ? 'off' : 'auto');

interface Net { saveData?: boolean; effectiveType?: string; type?: string }
/** Whether previews may start by themselves right now. */
export function autoplayAllowed(pref: AutoplayPref, net: Net | undefined, reducedMotion: boolean): boolean {
  if (pref === 'off' || reducedMotion || net?.saveData) return false;
  if (net?.effectiveType && /(^|-)(2g|3g)$/.test(net.effectiveType)) return false;
  if (pref === 'wifi') return net?.type === 'wifi' || net?.type === 'ethernet';
  return true;
}
