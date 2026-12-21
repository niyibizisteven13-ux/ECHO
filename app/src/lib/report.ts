import type { Category } from './problems';

/** An emoji for each topic, used as the big picture on every screen. */
export const CAT_EMOJI: Record<Category, string> = {
  food: '🍅', transport: '🛵', water: '💧', education: '📚', money: '💵', energy: '⚡', work: '🧰', other: '📌',
};

const WORDS: Array<[Category, RegExp]> = [
  ['water', /\b(water|tap|well|borehole|toilet|sanitation|drain|flood)/i],
  ['transport', /\b(moto|bus|taxi|road|transport|fuel|ride|traffic|bike)/i],
  ['food', /\b(food|tomato|maize|farm|harvest|market|crop|milk|vegetable|fruit|spoil)/i],
  ['education', /\b(school|student|campus|teacher|class|exam|print|book|university|fees)/i],
  ['money', /\b(money|loan|save|saving|bank|cash|debt|price|pay|mobile money)/i],
  ['energy', /\b(power|electric|light|solar|charcoal|gas|energy|blackout)/i],
  ['work', /\b(job|work|employ|hire|skill|salary|business|shop)/i],
];

/** Oasis picks the topic from the words, so the person never has to. */
export function guessCategory(text: string): Category {
  return WORDS.find(([, r]) => r.test(text))?.[0] ?? 'other';
}
