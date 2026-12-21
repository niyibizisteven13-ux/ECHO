/**
 * Paid help money rules. The solver pays Echo; Echo keeps a fee and pays the helper the rest
 * once the solver confirms the work. Whole Rwandan francs only (RWF has no cents).
 * Practice until the owner connects a licensed payment company: no money moves.
 */
export const FEE_RATE = 0.1; // Tornship's share. Owner decision; change here and in 0004_paid_help.sql.
export const MIN_PRICE = 500;
export const MAX_PRICE = 500_000;

export interface Split { price: number; fee: number; payout: number }

export function priceError(price: number): string | null {
  if (!Number.isInteger(price)) return 'Whole francs only.';
  if (price < MIN_PRICE) return `At least ${rwf(MIN_PRICE)}.`;
  if (price > MAX_PRICE) return `At most ${rwf(MAX_PRICE)}.`;
  return null;
}

/** Fee rounds to the nearest franc; the helper gets everything else, so fee + payout always equals the price. */
export function split(price: number): Split {
  const fee = Math.round(price * FEE_RATE);
  return { price, fee, payout: price - fee };
}

export const rwf = (n: number) => `RWF ${Math.round(n).toLocaleString('en-US')}`;

/** Oasis's first price guess for a helper, from how long the ask is. Helpers always set the real price. */
export function suggestPrice(ask: string): number {
  const words = ask.trim().split(/\s+/).filter(Boolean).length;
  return words > 40 ? 15_000 : words > 15 ? 10_000 : 5_000;
}
