import { hueOf } from '@/lib/problems';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** An Echo picture made from the post id and topic (ripples spreading out), used when there is no photo. Same post, same picture. */
export function PostVisual({ id, category }: { id: string; category?: string }) {
  const h = hash(id), hue = hueOf(category);
  const gid = 'g' + h.toString(36);
  const cx = 80 + (h % 240), cy = 80 + ((h >> 8) % 200);
  const dots = Array.from({ length: 7 }, (_, i) => ({ x: 20 + ((h >> i) % 360), y: 20 + ((h >> (i + 3)) % 360), r: 2 + (i % 3) }));
  return (
    <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 70% 24%)`} />
          <stop offset="1" stopColor={`hsl(${(hue + 40) % 360} 60% 9%)`} />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${gid})`} />
      <g fill="none" stroke={`hsl(${hue} 80% 70%)`} strokeWidth="6">
        {[60, 120, 180, 240].map((r, i) => <circle key={r} cx={cx} cy={cy} r={r} strokeOpacity={0.3 - i * 0.06} />)}
      </g>
      <g fill={`hsl(${hue} 90% 80%)`} fillOpacity=".5">{dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}</g>
    </svg>
  );
}
