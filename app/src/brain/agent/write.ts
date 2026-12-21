/**
 * Ready-to-send words for a project, fitted to its kind of business: the person copies them into their
 * own WhatsApp. Tornship never sends them. Short (under 45 words), plain text, no phone numbers,
 * no promises. With a model, Oasis rewrites them; without one, these are the answer.
 */
import { playbookFor } from '../business';
import type { Problem } from '../types';

export const WRITE_KINDS = ['test', 'sell', 'poster', 'followup', 'thanks'] as const;
export type WriteKind = (typeof WRITE_KINDS)[number];

export const WRITE_LABEL: Record<WriteKind, string> = {
  test: 'Test message', sell: 'Sale message', poster: 'Poster', followup: 'Follow-up', thanks: 'Thank-you',
};

export function writeFor(p: Problem & { name?: string; price?: number }, what: WriteKind, community = false): string {
  const b = playbookFor(p);
  const name = (p.name || '').trim();
  const price = p.price || b.price;
  // The person's own price has no unit we can be sure of; the playbook guess does.
  const at = community || !price ? '' : p.price ? ` at ${price} RWF` : ` at ${price} RWF per ${b.unit}`;
  const topic = p.title.replace(/[.!?]+$/, '');
  switch (what) {
    case 'test':
      return community
        ? `Hello. ${topic}. I want to fix this with neighbours. Do you have this problem too? Reply YES or NO.`
        : `Hello. ${topic}. I want to fix this${at}. ${b.ask} Reply YES or NO.`;
    case 'sell':
      return community
        ? `Hello. We start fixing it this week: ${topic.toLowerCase()}. Can you give one hour on Saturday? Reply YES and I tell you where.`
        : `Hello. ${name ? `${name} is open` : 'We are open'}${at}. You said yes before, so you are first. Reply with how many you want and when.`;
    case 'poster':
      return community
        ? `${topic.toUpperCase()}?\nNeighbours are fixing it together.\nCome on Saturday. Ask for ${name || 'the team'}.`
        : `${topic.toUpperCase()}?\n${name || 'We'} can help${at}.\nOrder today. Ask for ${name || 'us'} here.`;
    case 'followup':
      return `Hello again. Last week you said yes about this: ${topic.toLowerCase()}. Is it still a problem for you? Reply YES and I will tell you what is next.`;
    case 'thanks':
      return `Thank you for ${community ? 'helping' : 'buying'}. What one thing should we do better? If it helped, tell one friend who has the same problem.`;
  }
}
