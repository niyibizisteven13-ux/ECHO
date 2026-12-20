'use client';
import { useId } from 'react';

/**
 * The Echo logo, Steven's design (Dec 2026): a thinking face (🤔) on a seven-colour rainbow.
 * The seven colours live only in logos (tokens.css --brand-1..7); the app itself stays black and white.
 * `mono` draws only the face in the current text colour, for places that must stay one colour.
 */
const STOPS = [0, 18, 36, 54, 72, 88, 100];
const HAND = 'M176 286C188 286 195 296 193 314L190 336L276 314C291 310 300 328 285 336L234 354C246 355 250 370 238 377L228 381C240 383 243 397 231 404L220 409C228 413 227 424 215 429L182 439C146 446 124 422 128 386C131 364 144 348 158 334L160 304C161 292 168 286 176 286Z';

export function Face({ ink }: { ink: string }) {
  return (
    <g fill={ink}>
      <g fill="none" stroke={ink} strokeLinecap="round">
        <path strokeWidth="26" d="M129.5 344.2A154 154 0 1 1 251.5 409.9" />
        <path strokeWidth="18" d="M168 188Q198 172 228 186" />
        <path strokeWidth="18" d="M278 190Q308 180 338 192" />
        <path strokeWidth="17" d="M218 286Q254 274 288 294" />
      </g>
      <ellipse cx="200" cy="226" rx="18" ry="22" />
      <ellipse cx="304" cy="226" rx="18" ry="22" />
      <path d={HAND} />
    </g>
  );
}

export function EchoMark({ size = 28, mono = false }: { size?: number; mono?: boolean }) {
  const id = 'eg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (mono) return <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}><Face ink="currentColor" /></svg>;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}>
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          {STOPS.map((o, i) => <stop key={o} offset={`${o}%`} stopColor={`var(--brand-${i + 1})`} />)}
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${id})`} />
      <Face ink="var(--logo-ink)" />
    </svg>
  );
}
