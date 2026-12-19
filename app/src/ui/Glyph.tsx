import { Fragment } from 'react';
import { OasisMark } from '@/solve/OasisMark';
import { Icon, type IconName } from './Icon';

/**
 * Echo is black and white. Work done by AI shows the Oasis logo (✨ in data). Data still names things with an emoji (easy to read in code);
 * on screen each one becomes a one-colour line icon.
 */
const MAP: Record<string, IconName> = {
  '🙋': 'hand', '🙌': 'hand', '✋': 'hand', '😍': 'up', '👍': 'up', '🙅': 'down', '👎': 'down',
  '🤔': 'meh', '🤷': 'meh', '😐': 'meh', '😕': 'meh', '😶': 'meh', '🌫': 'meh', '🙂': 'user', '👤': 'user',
  '✅': 'check', '✓': 'check', '✔': 'check', '💰': 'money', '💵': 'money', '🎯': 'target', '🏷': 'tag',
  '🧮': 'chart', '📊': 'chart', '📈': 'chart', '💡': 'bulb', '🌱': 'sprout', '🌳': 'sprout', '🌿': 'sprout', '🌾': 'sprout',
  '📌': 'pin', '📍': 'pin', '💬': 'chat', '🗣': 'chat', '🧪': 'flask', '🔬': 'flask', '📣': 'megaphone',
  '➡': 'arrow', '➤': 'send', '↗': 'share', '📰': 'news', '🤝': 'handshake', '⚠': 'alert', '👥': 'users',
  '📅': 'calendar', '🗓': 'calendar', '🔁': 'repeat', '↺': 'repeat', '🛠': 'wrench', '🔧': 'wrench', '🧰': 'briefcase',
  '🚀': 'rocket', '🔖': 'bookmark', '👀': 'eye', '⚡': 'bolt', '🎉': 'party', '✉': 'mail', '✈': 'send',
  '🔔': 'bell', '🌙': 'moon', '🐢': 'clock', '🚫': 'stop', '🛑': 'stop', '📵': 'stop', '➕': 'plus', '✏': 'edit',
  '✍': 'edit', '📝': 'edit', '🔗': 'link', '📎': 'link', '📷': 'camera', '🖼': 'image', '📱': 'phone', '🚪': 'logout',
  '🗑': 'trash', '🔍': 'search', '🔎': 'search', '🌍': 'globe', '🎤': 'mic', '🎨': 'edit', '💻': 'laptop', '🚚': 'truck',
  '🍅': 'basket', '🛵': 'bike', '💧': 'drop', '📚': 'book', '🏢': 'building', '🏛': 'bank', '💼': 'briefcase',
  '👂': 'ear', '🧾': 'receipt', '⬇': 'download', '🛡': 'shield',
};

const EMOJI = /(\p{Extended_Pictographic}|[↗↺➤➡⬇✓✔])\uFE0F?(\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const key = (e: string) => e.replace(/\uFE0F/g, '').replace(/\u200D.*/, '');

export const iconFor = (e: string): IconName | undefined => MAP[key(e)];

/** One emoji as a line icon. Unknown ones are drawn in grey so nothing on screen is in colour. */
export function Glyph({ e, size = 22 }: { e: string; size?: number }) {
  // AI work is shown with the Oasis logo, never a generic AI sparkle.
  if (key(e) === '✨') return <OasisMark size={size} />;
  const name = iconFor(e);
  return name ? <Icon name={name} size={size} /> : <span className="gl-mono" aria-hidden="true">{e}</span>;
}

/** Text with emojis in it, shown with line icons in their place. */
export function Em({ children, size = 18 }: { children: string; size?: number }) {
  const out: React.ReactNode[] = [];
  let i = 0, last = 0;
  for (const m of children.matchAll(EMOJI)) {
    if (m.index! > last) out.push(<Fragment key={i++}>{children.slice(last, m.index)}</Fragment>);
    out.push(<span key={i++} className="gl-in" aria-hidden="true"><Glyph e={m[0]} size={size} /></span>);
    last = m.index! + m[0].length;
  }
  if (last < children.length) out.push(<Fragment key={i++}>{children.slice(last).replace(/^\s+/, out.length ? ' ' : '')}</Fragment>);
  return <>{out}</>;
}

/** Text without its emojis, for screen readers and titles. */
export const plainText = (s: string) => s.replace(EMOJI, '').replace(/\s+/g, ' ').trim();
