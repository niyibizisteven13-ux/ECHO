'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useT } from '@/i18n';
import type { Key } from '@/i18n/en';
import { Sheet } from './Sheet';

/** Keys on the feed act on the post at the top of the screen: the same buttons a tap would press. */
export const POST_KEYS: Record<string, string> = { l: 'metoo', c: 'comments', s: 'save', o: 'oasis', a: 'act' };
/** "g" then a letter goes to a tab, like Gmail and X. */
export const GO_KEYS: Record<string, string> = { h: '/', d: '/discover', s: '/solve', y: '/you' };

export const LIST: Array<{ keys: string[]; label: Key; then?: boolean }> = [
  { keys: ['j'], label: 'keys.next' }, { keys: ['k'], label: 'keys.prev' },
  { keys: ['l'], label: 'keys.metoo' }, { keys: ['c'], label: 'keys.comments' }, { keys: ['s'], label: 'keys.save' },
  { keys: ['o'], label: 'keys.oasis' }, { keys: ['a'], label: 'keys.act' },
  { keys: ['n'], label: 'keys.new' }, { keys: ['/'], label: 'keys.search' },
  { keys: ['g', 'h'], label: 'keys.home', then: true }, { keys: ['g', 'd'], label: 'keys.discover', then: true },
  { keys: ['g', 's'], label: 'keys.solve', then: true }, { keys: ['g', 'y'], label: 'keys.you', then: true },
  { keys: ['?'], label: 'keys.help' },
];

/** Typing, a modifier key or an open dialog: shortcuts stay out of the way. */
export function ignore(e: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'altKey' | 'target'>): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  const t = e.target as HTMLElement | null;
  if (t?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable="true"]')) return true;
  return !!document.querySelector('[role="dialog"][aria-modal="true"]');
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const top = () => (document.querySelector<HTMLElement>('.e-top')?.offsetHeight ?? 0) + 8;

/** The post that is reading now: the first card whose bottom is still well below the top bar. */
function current(): HTMLElement | null {
  const cards = [...document.querySelectorAll<HTMLElement>('.f-card')];
  const y = top();
  return cards.find((c) => c.getBoundingClientRect().bottom > y + 120) ?? null;
}

function step(dir: 1 | -1) {
  const cards = [...document.querySelectorAll<HTMLElement>('.f-card')];
  if (!cards.length) return;
  const y = top();
  const i = cards.findIndex((c) => c.getBoundingClientRect().top >= y - 4);
  const at = i < 0 ? cards.length : i;
  // "Next" skips the card already lined up at the top; "previous" goes to the one just above.
  const lined = at < cards.length && Math.abs(cards[at].getBoundingClientRect().top - y) < 6;
  const to = cards[Math.min(cards.length - 1, Math.max(0, dir === 1 ? (lined ? at + 1 : at) : at - 1))];
  window.scrollTo({ top: window.scrollY + to.getBoundingClientRect().top - y, behavior: calm() ? 'auto' : 'smooth' });
  to.focus({ preventScroll: true });
}

/** Focus the Discover search box, after moving there if needed. */
function search(path: string, push: (h: string) => void) {
  if (path !== '/discover') push('/discover');
  let n = 0;
  const go = () => { const el = document.querySelector<HTMLInputElement>('.d-search'); if (el) el.focus(); else if (n++ < 60) requestAnimationFrame(go); };
  go();
}

/** Keyboard shortcuts for laptops, like Instagram and X on the web. Press ? for the list. */
export function Shortcuts() {
  const r = useRouter();
  const path = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const t = useT();
  useEffect(() => {
    let g = 0;
    const on = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement)?.closest?.('input,textarea')) { e.preventDefault(); setOpen((x) => !x); return; }
      if (ignore(e)) return;
      const k = e.key.toLowerCase();
      if (g && performance.now() - g < 1200 && GO_KEYS[k]) { e.preventDefault(); g = 0; r.push(GO_KEYS[k]); return; }
      g = 0;
      if (k === 'g') { g = performance.now(); return; }
      if (k === 'j' || k === 'k') { e.preventDefault(); step(k === 'j' ? 1 : -1); return; }
      if (k === 'n') { e.preventDefault(); r.push('/new'); return; }
      if (e.key === '/') { e.preventDefault(); search(path, r.push); return; }
      if (POST_KEYS[k]) {
        const b = current()?.querySelector<HTMLButtonElement>(`[data-k="${POST_KEYS[k]}"]`);
        if (b) { e.preventDefault(); b.click(); }
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [r, path]);
  if (!open) return null;
  return (
    <Sheet title={t('keys.title')} onClose={() => setOpen(false)}>
      <ul className="ks">
        {LIST.map((x) => (
          <li key={x.label}>
            <span>{t(x.label)}</span>
            <span className="ks-k">{x.keys.map((k, i) => <span key={k + i}>{i > 0 && x.then && <small>{t('keys.then')}</small>}<kbd>{k}</kbd></span>)}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
