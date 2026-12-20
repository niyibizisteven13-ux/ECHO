'use client';
import { useId } from 'react';

/**
 * The Echo logo, Steven's design (Dec 20, 2026): a white thinking speech bubble with a hand, on a three-colour
 * gradient (indigo, magenta violet, amber coral). The face is cut out of the bubble, so the gradient shows through.
 * The three colours live only in logos (tokens.css --brand-1..3); the app itself stays black and white.
 * `mono` draws only the bubble in the current text colour, for places that must stay one colour.
 */
const BUBBLE = 'M256 100C346 100 416 168 416 254C416 306 390 352 350 380L360 426C362 434 354 440 346 436L298 408C284 411 270 412 256 412C166 412 96 344 96 254C96 168 166 100 256 100Z';
const HAND = 'M176 294C188 294 194 304 192 322L188 344L276 322C292 318 300 338 284 346L236 362C248 364 250 380 238 386L228 390C240 392 242 406 230 412L218 418C226 422 224 434 212 438L180 446C146 452 126 428 130 392C133 370 146 354 158 340L160 312C161 300 168 294 176 294Z';

function Mark({ id, ink }: { id: string; ink: string }) {
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
        <rect width="512" height="512" fill="white" />
        <g fill="none" stroke="black" strokeLinecap="round">
          <path strokeWidth="15" d="M176 164Q204 148 230 162" />
          <path strokeWidth="15" d="M282 168Q310 176 334 166" />
          <path strokeWidth="14" d="M218 282Q254 274 288 292" />
          <path strokeWidth="24" strokeLinejoin="round" d={HAND} />
        </g>
        <ellipse cx="208" cy="212" rx="17" ry="22" fill="black" />
        <ellipse cx="304" cy="222" rx="17" ry="22" fill="black" />
      </mask>
      <g mask={`url(#${id})`} fill={ink}>
        <path d={BUBBLE} />
        <path d={HAND} />
      </g>
    </>
  );
}

export function EchoMark({ size = 28, mono = false }: { size?: number; mono?: boolean }) {
  const id = 'eg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}>
      {!mono && (
        <>
          <defs>
            <linearGradient id={id + 'g'} x1="12%" y1="8%" x2="88%" y2="92%">
              <stop offset="0%" stopColor="var(--brand-1)" />
              <stop offset="52%" stopColor="var(--brand-2)" />
              <stop offset="100%" stopColor="var(--brand-3)" />
            </linearGradient>
          </defs>
          <rect width="512" height="512" rx="116" fill={`url(#${id}g)`} />
        </>
      )}
      <Mark id={id + 'm'} ink={mono ? 'currentColor' : 'var(--logo-ink)'} />
    </svg>
  );
}
