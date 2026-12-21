'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/i18n';
import type { Key } from '@/i18n/en';
import { useLocal } from '@/lib/bus';
import { localStats } from '@/pro/earn';
import { closeProIntro, markProIntroSeen } from '@/pro/intro';
import { PRO_BAR, progress, type ProKey } from '@/pro/standard';
import { useAccount } from './hooks';
import { Icon } from './Icon';

const WHY: [Key, Key][] = [['prointro.earn', 'prointro.earn_text'], ['prointro.badge', 'prointro.badge_text'], ['prointro.impact', 'prointro.impact_text']];
const TAKES: ProKey[] = ['posts', 'proven', 'answers', 'solved', 'days'];

/**
 * The Pro introduction, one card in the Home feed, shown once per phone. Same voice as the Professional dashboard:
 * type, numbers and hairlines, no colour, no illustration. The numbers are the real standard (standard.ts).
 */
export function ProIntro({ onClose }: { onClose: () => void }) {
  const t = useT();
  const account = useAccount();
  const pct = useLocal(() => (account ? Math.round(progress(localStats(account)) * 100) : null), null, [account]);
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  // Seen once half of it was on screen. It stays for this visit, so it never disappears while being read.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { markProIntroSeen(); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      markProIntroSeen();
      setInView(true);
      io.disconnect();
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const close = () => { closeProIntro(); onClose(); };

  return (
    <section ref={ref} className={'pi' + (inView ? ' in' : '')} aria-labelledby="pi-h">
      <header className="pi-top">
        <span className="px-eyebrow">{t('prointro.eyebrow')}</span>
        <button type="button" className="pi-x" onClick={close} aria-label={t('action.close')}><Icon name="close" size={18} /></button>
      </header>
      <h2 id="pi-h" className="pi-h">{t('prointro.title')}</h2>
      <p className="pi-sub">{t('prointro.sub')}</p>

      <ol className="pi-why">
        {WHY.map(([h, s], i) => (
          <li key={h}>
            <span className="pi-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span className="pi-w"><b>{t(h)}</b><small>{t(s)}</small></span>
            {h === 'prointro.badge' && <span className="px-mark" aria-hidden="true">PRO</span>}
          </li>
        ))}
      </ol>

      <h3 className="px-label pi-label">{t('prointro.takes')}</h3>
      <ul className="pi-std">
        {TAKES.map((k) => <li key={k}><b>{PRO_BAR[k]}</b><small>{t(`prointro.${k}` as Key)}</small></li>)}
      </ul>

      <Link href="/pro" className="px-claim pi-go" onClick={() => closeProIntro()}>{t('prointro.go')}<Icon name="chev" size={18} /></Link>
      <p className="pi-fine">{pct !== null && <b>{t('prointro.yours', { pct })} </b>}{t('prointro.fine')}</p>
    </section>
  );
}
