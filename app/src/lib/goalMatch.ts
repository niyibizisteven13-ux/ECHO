/** Which of the 17 goals a post belongs to. Loaded on the first tap of a topic, so Home opens lighter. */
/** A post's own topic gives its first goal. */
const BY_CATEGORY: Record<string, string> = {
  food: 'hunger', transport: 'cities', water: 'water', education: 'education', money: 'poverty', energy: 'energy', work: 'work',
};

/** Words in a post's title or text that point to a goal. Whole words only, English for now. */
const WORDS: Array<[string, RegExp]> = [
  ['poverty', /\b(poor|poverty|afford|loans?|savings?|debt)\b/i],
  ['hunger', /\b(hunger|hungry|food|farm(ers?|ing)?|crops?|harvest|maize|beans|produce|nutrition|meals?)\b/i],
  ['health', /\b(health|clinic|hospital|sick|disease|malaria|medicine|doctors?|nurses?|mental)\b/i],
  ['education', /\b(school|students?|teachers?|learn(ing)?|class(es)?|campus|university|books?|printing)\b/i],
  ['equality', /\b(women|girls?|gender|mothers?|female)\b/i],
  ['water', /\b(water|sanitation|toilets?|latrines?|wells?|taps?)\b/i],
  ['energy', /\b(energy|electricity|power|solar|charcoal|fuel|light(ing)?)\b/i],
  ['work', /\b(jobs?|work(ers)?|wages?|income|sell(ers)?|business|market)\b/i],
  ['innovation', /\b(roads?|internet|app|digital|factory|industry|bridges?|network)\b/i],
  ['fairness', /\b(inequality|disab(led|ility)|refugees?|excluded|rural)\b/i],
  ['cities', /\b(city|town|transport|moto|bus(es)?|housing|rooms?|rent|traffic|streets?)\b/i],
  ['consumption', /\b(waste|plastic|recycl\w*|lose|loss|spoil\w*|rot\w*)\b/i],
  ['climate', /\b(climate|floods?|drought|heat|weather|emissions?)\b/i],
  ['oceans', /\b(ocean|sea|lake|fish(ing)?|river)\b/i],
  ['land', /\b(forest|trees?|soil|land|erosion|wildlife|animals?)\b/i],
  ['peace', /\b(peace|justice|courts?|police|corrupt\w*|crime|safety|violence|rights)\b/i],
  ['partnerships', /\b(partners?(hip)?|cooperatives?|together|donors?)\b/i],
];

/** Which goals a post belongs to: its topic first, then the goals its words point to. Never empty-handed for a known topic. */
export function goalsOf(p: { title: string; body?: string; category?: string; quote?: string }): string[] {
  const out = new Set<string>();
  const first = p.category ? BY_CATEGORY[p.category] : undefined;
  if (first) out.add(first);
  const text = [p.title, p.body, p.quote].filter(Boolean).join(' ');
  for (const [id, re] of WORDS) if (re.test(text)) out.add(id);
  return [...out];
}
