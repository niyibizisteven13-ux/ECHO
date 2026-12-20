/**
 * Read what happened from plain words, in any door (Oasis chat, the Solve box, WhatsApp, email):
 * "3 said yes and 1 no", "sold 4 at 500", "two maybe". Counts only what the person wrote; no guessing.
 */
export interface Result { yes: number; maybe: number; no: number; sold: number; price: number }

const WORD: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const N = '(\\d{1,3}|zero|one|two|three|four|five|six|seven|eight|nine|ten)';
const val = (w: string | undefined) => (w === undefined ? 0 : /^\d+$/.test(w) ? Number(w) : WORD[w] ?? 0);
const grab = (t: string, re: RegExp) => val(re.exec(t)?.[1]);
const said = (k: string) => new RegExp(`${N}\\s+(?:people\\s+|of them\\s+)?(?:said\\s+|say\\s+)?${k}\\b`);

export function parseResult(text: string): Result | null {
  const t = text.toLowerCase().replace(/,/g, ' ');
  const r: Result = {
    yes: Math.min(50, grab(t, said('yes'))),
    maybe: Math.min(50, grab(t, said('maybe'))),
    no: Math.min(50, grab(t, said('no'))),
    sold: Math.min(200, grab(t, new RegExp(`sold\\s+${N}`)) || grab(t, new RegExp(`${N}\\s+(?:sales?|sold|orders?)\\b`))),
    price: Math.min(10_000_000, Number(/(?:\bat|\bfor|\brwf|\beach)\s*(\d{2,7})\b/.exec(t)?.[1] ?? 0)),
  };
  return r.yes || r.maybe || r.no || r.sold ? r : null;
}

export const resultText = (r: Result) =>
  [r.yes && `${r.yes} yes`, r.maybe && `${r.maybe} maybe`, r.no && `${r.no} no`, r.sold && `${r.sold} sold`].filter(Boolean).join(', ');
