/**
 * How a Solve project is really going, from its own numbers. Pure rules, no AI, so Oasis can say
 * "3 of 5 said yes, now sell to those 3" with or without a model. Numbers come from the phone;
 * nothing here is a guess except where it says so.
 */
export interface Numbers {
  mode: 'business' | 'community';
  /** Answers to the test message. */
  yes: number; maybe: number; no: number;
  /** Each sale's price in RWF. */
  sales: number[];
  price: number; cost: number;
  /** Money spent on the project (RWF). */
  spent: number;
}

export interface Verdict {
  /** One short line: where the project stands. */
  stage: 'test' | 'rethink' | 'sell' | 'grow' | 'fix';
  line: string;
  /** The one next thing to do. */
  next: string;
  /** Money so far, only for businesses with sales. */
  money?: { revenue: number; costs: number; profit: number };
  warn?: string;
}

export const TEST_SIZE = 5;

export function verdict(n: Numbers): Verdict {
  const asked = n.yes + n.maybe + n.no;
  if (asked < TEST_SIZE) {
    const left = TEST_SIZE - asked;
    return { stage: 'test', line: asked ? `${asked} of ${TEST_SIZE} answered: ${n.yes} yes.` : 'Nobody asked yet.', next: `Send the test message to ${left} more ${left === 1 ? 'person' : 'people'} who have this problem.` };
  }
  const rate = n.yes / asked;
  if (rate < 0.4 && !n.sales.length) {
    return { stage: 'rethink', line: `Only ${n.yes} of ${asked} said yes.`, next: n.maybe ? `Ask the ${n.maybe} who said maybe what would make it a yes, then change one thing (price, place or time).` : 'Ask the ones who said no why, then change one thing (price, place or time) and test again.' };
  }
  if (n.mode === 'community') {
    return { stage: 'fix', line: `${n.yes} of ${asked} want it fixed.`, next: `Ask the ${n.yes} who said yes to meet once this week and agree on the first fix.` };
  }
  if (!n.sales.length) {
    return { stage: 'sell', line: `${n.yes} of ${asked} said yes. A yes is not a sale yet.`, next: `Go back to the ${n.yes} who said yes and ask them to buy one today${n.price ? ` at ${n.price} RWF` : ''}.` };
  }
  const revenue = n.sales.reduce((a, b) => a + b, 0);
  const costs = n.cost * n.sales.length + n.spent;
  const profit = revenue - costs;
  const avg = Math.round(revenue / n.sales.length);
  const warn = n.cost && avg <= n.cost ? `You sell at ${avg} RWF but each one costs ${n.cost} RWF: every sale loses money. Raise the price or cut the cost first.` : undefined;
  return {
    stage: 'grow',
    line: `${n.sales.length} sold, ${revenue} RWF in. ${profit >= 0 ? `${profit} RWF left after costs.` : `${-profit} RWF short after costs.`}`,
    next: warn ? 'Fix the price before you sell more.' : n.sales.length < 10 ? `Ask each buyer to bring one friend. Aim for ${10 - n.sales.length} more sales this week.` : 'Write down what sells most and do more of that. Ask buyers what to add.',
    money: { revenue, costs, profit },
    warn,
  };
}
