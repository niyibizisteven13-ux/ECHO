import { hueOf } from '@/lib/problems';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** An Echo visual made from the post id and category, used when there is no photograph. Same post, same picture. */
export function PostVisual({ id, category }: { id: string; category?: string }) {
  const h = hash(id), hue = hueOf(category);
  const gid = 'g' + h.toString(36);
  const cx = 120 + (h % 400), r0 = 60 + ((h >> 8) % 50);
  const dots = Array.from({ length: 7 }, (_, i) => ({ x: 40 + ((h >> i) % 560), y: 30 + ((h >> (i + 3)) % 300), r: 2 + (i % 3) }));
  const arch = (dx: number) => `M ${cx + dx} 380 L ${cx + dx} 200 A ${r0} ${r0} 0 0 1 ${cx + dx + r0 * 2} 200 L ${cx + dx + r0 * 2} 380`;
  return (
    <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 70% 22%)`} />
          <stop offset="1" stopColor={`hsl(${(hue + 40) % 360} 60% 8%)`} />
        </linearGradient>
        <radialGradient id={gid + 'r'} cx=".8" cy=".1" r=".7"><stop offset="0" stopColor={`hsl(${hue} 90% 60%)`} stopOpacity=".35" /><stop offset="1" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#${gid})`} />
      <rect width="640" height="360" fill={`url(#${gid}r)`} />
      <g fill="none" stroke={`hsl(${hue} 80% 70%)`} strokeOpacity=".28" strokeWidth="10" strokeLinecap="round">
        <path d={arch(-26)} /><path d={arch(26)} />
      </g>
      <g fill={`hsl(${hue} 90% 80%)`} fillOpacity=".5">{dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}</g>
    </svg>
  );
}
