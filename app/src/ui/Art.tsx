import { hueOf } from '@/lib/problems';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const hsl = (h: number, s: number, l: number, a = 1) => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}% / ${a})`;

type P = { hue: number; seed: number };

/** Each scene is drawn in the upper 60% so the headline can sit on the lower part. */
function Market({ hue, seed }: P) {
  const tom = [[120, 300], [160, 292], [200, 302], [240, 292], [280, 300], [140, 262], [180, 256], [222, 260], [262, 264]];
  return (
    <g>
      <g className="e-fl1">
        <path d="M60 150h280l22 62H38z" fill={hsl(hue + 10, 70, 58)} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${60 + i * 40} 150h40l-4 62h-40z`} fill={i % 2 ? hsl(hue, 20, 96) : hsl(hue + 10, 78, 52)} opacity=".95" />)}
        <path d="M38 212h324c0 14-20 22-40 22s-40-8-40-22c0 14-20 22-40 22s-40-8-40-22c0 14-20 22-40 22s-40-8-40-22c0 14-20 22-40 22s-40-8-40-22z" fill={hsl(hue + 10, 70, 44)} />
        <rect x="68" y="214" width="6" height="150" rx="3" fill={hsl(hue, 25, 80)} /><rect x="326" y="214" width="6" height="150" rx="3" fill={hsl(hue, 25, 80)} />
      </g>
      <rect x="86" y="318" width="228" height="64" rx="10" fill={hsl(hue - 6, 45, 24)} />
      <rect x="86" y="318" width="228" height="12" rx="6" fill={hsl(hue - 6, 40, 34)} />
      {tom.map(([x, y], i) => (
        <g key={i} transform={`translate(${x + ((seed >> i) % 6) - 3} ${y})`}>
          <circle r="20" fill={hsl(6, 82, 52)} /><circle r="20" fill={hsl(6, 82, 52)} /><circle cx="-6" cy="-7" r="6" fill="#fff" opacity=".28" />
          <path d="M-7 -19q7 6 14 0q-7-6-14 0z" fill={hsl(130, 55, 38)} />
        </g>
      ))}
      <circle cx="330" cy="86" r="34" fill={hsl(hue + 10, 95, 70)} opacity=".9" />
    </g>
  );
}
function Moto({ hue }: P) {
  return (
    <g>
      <g className="e-fl1">
        <rect x="40" y="372" width="320" height="10" rx="5" fill={hsl(hue, 30, 70, .35)} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={50 + i * 84} y="396" width="44" height="8" rx="4" fill={hsl(hue, 30, 80, .45)} />)}
        <g stroke={hsl(hue, 90, 70)} strokeWidth="9" strokeLinecap="round" fill="none">
          <circle cx="118" cy="320" r="44" /><circle cx="286" cy="320" r="44" />
        </g>
        <g fill={hsl(hue, 50, 12)}><circle cx="118" cy="320" r="12" /><circle cx="286" cy="320" r="12" /></g>
        <path d="M118 320 L170 238 L238 238 L286 320 M170 238 L150 205 L190 205 M238 238 L266 196 L292 196" stroke={hsl(hue, 85, 78)} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M150 238h96q10 0 8 12H146q-6-10 4-12z" fill={hsl(hue + 150, 80, 60)} />
        <circle cx="190" cy="160" r="19" fill={hsl(30, 40, 28)} /><path d="M165 208q-6-40 24-44q30 4 22 44z" fill={hsl(hue + 150, 80, 60)} />
        <path d="M205 176l56 28" stroke={hsl(30, 40, 28)} strokeWidth="9" strokeLinecap="round" />
      </g>
      <g transform="translate(60 90)">
        <rect width="62" height="76" rx="12" fill={hsl(hue, 80, 60)} /><rect x="10" y="10" width="42" height="24" rx="5" fill={hsl(hue, 50, 12)} />
        <path d="M62 30h12q10 0 10 10v22" stroke={hsl(hue, 80, 60)} strokeWidth="7" fill="none" strokeLinecap="round" />
        <text x="31" y="28" textAnchor="middle" fontSize="15" fontWeight="800" fill={hsl(hue, 90, 70)}>1,9k</text>
      </g>
    </g>
  );
}
function Water({ hue, seed }: P) {
  const can = (x: number, y: number, c: number) => (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="0" width="86" height="104" rx="16" fill={hsl(c, 80, 55)} />
      <rect x="8" y="10" width="14" height="84" rx="7" fill="#fff" opacity=".18" />
      <path d="M52 0v-16h22v16" stroke={hsl(c, 80, 40)} strokeWidth="9" fill="none" strokeLinejoin="round" />
      <rect x="26" y="-30" width="28" height="18" rx="5" fill={hsl(c, 70, 38)} />
      <path d="M43 40q-14 20 0 32q14-12 0-32z" fill="#fff" opacity=".55" />
    </g>
  );
  return (
    <g>
      <g className="e-fl1">
        {can(70, 250, hue)}{can(170, 220, hue + 14)}{can(264, 262, hue - 10)}
      </g>
      {[0, 1, 2].map((i) => <path key={i} d={`M0 ${372 + i * 22}q50-18 100 0t100 0t100 0t100 0v200H0z`} fill={hsl(hue, 80, 46 - i * 9, .55)} />)}
      {[[90, 110], [250, 90], [310, 170], [150, 150]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} d={`M0 0q-${10 + (seed % 3)} 18 0 28q${10 + (seed % 3)}-10 0-28z`} fill={hsl(hue, 90, 75)} opacity=".8" />)}
    </g>
  );
}
function Print({ hue }: P) {
  return (
    <g>
      <g className="e-fl1">
        <g transform="rotate(-6 200 150)"><rect x="132" y="80" width="136" height="170" rx="6" fill="#f4f7f5" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="150" y={102 + i * 18} width={i % 3 === 2 ? 70 : 100} height="7" rx="3.5" fill={hsl(hue, 30, 70)} />)}
        </g>
        <rect x="70" y="236" width="260" height="110" rx="22" fill={hsl(hue, 30, 22)} />
        <rect x="70" y="236" width="260" height="38" rx="19" fill={hsl(hue, 30, 30)} />
        <rect x="104" y="296" width="192" height="12" rx="6" fill={hsl(hue, 40, 10)} />
        <circle cx="296" cy="256" r="7" fill={hsl(140, 80, 55)} />
        <rect x="120" y="316" width="160" height="70" rx="4" fill="#fff" />
        {[0, 1].map((i) => <rect key={i} x="136" y={330 + i * 20} width="120" height="7" rx="3.5" fill={hsl(hue, 30, 70)} />)}
      </g>
      <g fill={hsl(hue, 80, 75)}><path d="M64 120l8-18 8 18 18 8-18 8-8 18-8-18-18-8z" opacity=".85" /><circle cx="330" cy="120" r="6" /><circle cx="52" cy="210" r="4" /></g>
    </g>
  );
}
function Money({ hue }: P) {
  const coin = (x: number, y: number, k = 1) => <g transform={`translate(${x} ${y}) scale(${k})`}><ellipse rx="52" ry="16" cy="10" fill={hsl(hue, 70, 30)} /><ellipse rx="52" ry="16" fill={hsl(hue, 85, 62)} /><ellipse rx="38" ry="10" fill={hsl(hue, 80, 52)} /><text textAnchor="middle" y="5" fontSize="14" fontWeight="800" fill={hsl(hue, 90, 85)}>RWF</text></g>;
  return (
    <g>
      <g className="e-fl1">
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={74 + i * 50} y={290 - i * 34} width="36" height={90 + i * 34} rx="8" fill={hsl(hue, 85, 48 + i * 4)} opacity=".95" /></g>)}
        <path d="M70 270 L130 236 L190 196 L250 160 L320 108" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" strokeDasharray="2 14" />
        <path d="M296 104l30 2-8 28z" fill="#fff" />
        {coin(110, 130, .9)}{coin(110, 118, .9)}{coin(110, 106, .9)}
        {coin(300, 330, 1)}
      </g>
    </g>
  );
}
function Energy({ hue }: P) {
  return (
    <g>
      <g className="e-fl1">
        <circle cx="300" cy="100" r="42" fill={hsl(hue, 100, 65)} /><g stroke={hsl(hue, 100, 70)} strokeWidth="6" strokeLinecap="round">{Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283; return <path key={i} d={`M${300 + Math.cos(a) * 54} ${100 + Math.sin(a) * 54}L${300 + Math.cos(a) * 70} ${100 + Math.sin(a) * 70}`} />; })}</g>
        <g transform="skewX(-14) translate(46 0)">
          <rect x="60" y="210" width="240" height="130" rx="10" fill={hsl(210, 70, 26)} />
          {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => <rect key={c + '' + r} x={68 + c * 58} y={218 + r * 40} width="52" height="34" rx="4" fill={hsl(210, 75, 40 + ((c + r) % 2) * 6)} />))}
        </g>
        <path d="M200 300 l-24 52h20l-8 40 36-58h-22l14-34z" fill={hsl(hue, 100, 62)} stroke={hsl(hue, 100, 80)} strokeWidth="2" />
      </g>
    </g>
  );
}
function Work({ hue }: P) {
  return (
    <g>
      <g className="e-fl1">
        <rect x="80" y="210" width="240" height="160" rx="22" fill={hsl(hue, 70, 46)} />
        <rect x="80" y="262" width="240" height="14" fill={hsl(hue, 70, 34)} />
        <rect x="186" y="256" width="28" height="30" rx="8" fill={hsl(hue, 40, 86)} />
        <path d="M150 210v-26q0-16 16-16h68q16 0 16 16v26" stroke={hsl(hue, 70, 62)} strokeWidth="14" fill="none" strokeLinejoin="round" />
        <path d="M96 226h208" stroke="#fff" strokeOpacity=".2" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g fill={hsl(hue, 90, 80)}>{[[70, 110, 9], [330, 86, 7], [300, 180, 5], [110, 70, 5]].map(([x, y, r], i) => <path key={i} transform={`translate(${x} ${y}) scale(${r / 9})`} d="M0-14l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" />)}</g>
    </g>
  );
}
function Other({ hue }: P) {
  const arch = (dx: number) => `M${150 + dx} 380 L${150 + dx} 220 A60 60 0 0 1 ${270 + dx} 220 L${270 + dx} 380`;
  return (
    <g className="e-fl1" fill="none" stroke={hsl(hue, 90, 72)} strokeWidth="14" strokeLinecap="round">
      <path d={arch(-30)} /><path d={arch(30)} strokeOpacity=".7" /><circle cx="210" cy="260" r="110" strokeOpacity=".25" strokeWidth="6" />
    </g>
  );
}

const SCENES: Record<string, (p: P) => React.ReactElement> = { food: Market, transport: Moto, water: Water, education: Print, money: Money, energy: Energy, work: Work, other: Other };

/** A hand-drawn style scene for each topic, in 4:5. The same post always gets the same picture. */
export function Art({ id, category }: { id: string; category?: string }) {
  const seed = hash(id), hue = hueOf(category), k = 'a' + seed.toString(36);
  const Scene = SCENES[category ?? 'other'] ?? Other;
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={k + 'b'} x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stopColor={hsl(hue, 70, 24)} /><stop offset=".6" stopColor={hsl(hue + 30, 60, 12)} /><stop offset="1" stopColor={hsl(hue + 30, 50, 5)} /></linearGradient>
        <radialGradient id={k + 'g'} cx=".75" cy=".12" r=".8"><stop offset="0" stopColor={hsl(hue, 95, 62)} stopOpacity=".55" /><stop offset="1" stopOpacity="0" /></radialGradient>
        <linearGradient id={k + 'v'} x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".88" /></linearGradient>
        <filter id={k + 'n'}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0" /></filter>
      </defs>
      <rect width="400" height="500" fill={`url(#${k}b)`} />
      <rect width="400" height="500" fill={`url(#${k}g)`} />
      <circle cx="320" cy="60" r="150" fill={hsl(hue, 90, 60, .1)} />
      <g transform="translate(22 -44) scale(.9)"><Scene hue={hue} seed={seed} /></g>
      <rect width="400" height="500" filter={`url(#${k}n)`} opacity=".07" />
      <rect width="400" height="500" fill={`url(#${k}v)`} />
    </svg>
  );
}
