'use client';

import dynamic from 'next/dynamic';
import type { Kit } from '@/brain/types';
import { businessPotential, problemConfidence, statusOf } from '@/evidence/score';
import { ACTIONS, cleanGoalText, isPublicIssue } from '@/lib/actions';
import { useLocal } from '@/lib/bus';
import { loadRead } from '@/lib/postPlan';
import { evidenceFor, loadMe, NO_MINE, type StoredProblem } from '@/lib/problems';
import { useT } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { OasisLoader } from '@/ui/OasisLoader';
import { OasisMark } from './OasisMark';
import { money } from './engine';

// Only a video post shows what Oasis read, so those details load when needed.
const ReadDetails = dynamic(() => import('@/ui/VideoRead').then((m) => m.ReadDetails), { ssr: false });

const STATUS_WORDS: Record<ReturnType<typeof statusOf>, string> = {
  REPORTED: 'Reported', 'EARLY EVIDENCE': 'Early evidence', CONFIRMED: 'Confirmed', 'STRONG EVIDENCE': 'Strong evidence',
};

/**
 * What Oasis read in a post, the first time someone taps Solve: the verdict as two numbers, then the plan as a
 * numbered hairline list (who, cheapest fix, price, first step, risk), the video, the poster's documents and tags.
 * Oasis paper and serif, like /oasis: quiet and editorial, nothing that looks generated. One green button: Begin.
 */
export function PostRead({ p, kit, offline, onBegin, onClose, again }: {
  p: StoredProblem; kit: Kit | undefined; offline: boolean; onBegin: () => void; onClose: () => void; again?: boolean;
}) {
  const t = useT();
  const mine = useLocal(() => loadMe(p.id), NO_MINE, [p.id]);
  const read = useLocal(() => loadRead(p.id)?.read ?? null, null, [p.id]);
  const web = useLocal(() => loadRead(p.id)?.research ?? null, null, [p.id]);
  const ev = evidenceFor(p, mine);
  const conf = problemConfidence(ev, p.origin ?? 'community');
  const pub = isPublicIssue(p);
  const biz = pub ? null : businessPotential(ev);

  const rows: Array<[string, string, string?]> = kit ? [
    [t('read.who'), kit.who],
    [t('read.fix'), kit.idea.title, kit.idea.how],
    ...(!pub && kit.price > 0 ? [[t('read.price'), money(kit.price), t('read.price_note')] as [string, string, string]] : []),
    ...(kit.week[0] ? [[t('read.first'), kit.week[0]] as [string, string]] : []),
    [t('read.risk'), kit.risk],
  ].filter((r) => r[1]) as Array<[string, string, string?]> : [];

  return (
    <div className="pr oa-page" role="dialog" aria-modal="true" aria-labelledby="pr-h">
      <header className="oi-top">
        <button type="button" className="px-back" aria-label={again ? t('action.close') : t('action.back')} onClick={again ? onBegin : onClose}>
          <Icon name={again ? 'close' : 'back'} size={22} />
        </button>
      </header>

      <section className="pr-hero">
        <OasisMark size={48} />
        <h1 id="pr-h" className="pr-h">{t('read.title')}</h1>
        <p className="pr-lede">{p.title}</p>
      </section>

      <dl className="pr-nums" aria-label={t('read.verdict')}>
        <div><dt>{STATUS_WORDS[statusOf(conf)]}</dt><dd>{conf}<small>/100</small></dd></div>
        {biz !== null && <div><dt>{t('read.business')}</dt><dd>{biz}<small>/100</small></dd></div>}
      </dl>

      {p.goal && (
        <p className="pr-wants"><span>{t('read.wants')}</span><b>{(p.goal === 'act' && cleanGoalText(p.goalText)) || ACTIONS[p.goal].label}</b><small>{ACTIONS[p.goal].hint}</small></p>
      )}

      <section className="oi-sec pr-sec" aria-label={t('read.title')}>
        {kit ? (
          <ol className="oi-list">
            {rows.map(([h, b, more], i) => (
              <li key={h}><span className="oi-n">{String(i + 1).padStart(2, '0')}</span><div><h3>{h}</h3><p className="pr-b">{b}</p>{more && <p>{more}</p>}</div></li>
            ))}
          </ol>
        ) : offline ? <p className="oi-p">{t('read.offline')}</p>
          : <div className="pr-wait"><OasisLoader size={32} statusText={t('read.reading')} /></div>}
      </section>

      {read && (
        <section className="oi-sec pr-sec" aria-labelledby="pr-video">
          <h2 id="pr-video" className="oi-h2">{t('read.video')}</h2>
          <p className="oi-p">{read.summary}</p>
          <ReadDetails r={read} />
        </section>
      )}

      {web && !read && (
        <section className="oi-sec pr-sec" aria-labelledby="pr-web">
          <h2 id="pr-web" className="oi-h2">{t('read.research')}</h2>
          <dl className="vr-rows">
            {([['read.r_rivals', web.rivals], ['read.r_rules', web.rules], ['read.r_found', web.found], ['read.r_ideas', web.ideas], ['read.r_better', web.better ? [web.better] : []]] as const)
              .filter(([, v]) => v.length).map(([k, v]) => (
                <div key={k}><dt>{t(k)}</dt>{v.map((x) => <dd key={x}>{x}</dd>)}</div>
              ))}
          </dl>
          {web.sources.length > 0 && (
            <ul className="vr-src" aria-label="Sources">
              {web.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a></li>)}
            </ul>
          )}
        </section>
      )}

      {(p.docs?.length ?? 0) > 0 && (
        <section className="oi-sec pr-sec" aria-labelledby="pr-docs">
          <h2 id="pr-docs" className="oi-h2">{t('read.docs')}</h2>
          <ul className="pr-docs">
            {p.docs!.map((d) => (
              <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer nofollow"><Icon name="evidence" size={20} /><span><b>{d.name}</b><small>{d.type} · {d.host}</small></span><Icon name="share" size={16} /></a></li>
            ))}
          </ul>
          <p className="pr-small">{t('read.docs_note')}</p>
        </section>
      )}

      {(p.mentions?.length ?? 0) > 0 && (
        <p className="pr-tags"><span>{t('read.tagged')}</span>{p.mentions!.map((m) => <b key={m}>@{m}</b>)}</p>
      )}

      <footer className="oi-foot pr-foot">
        <p>{read ? t('read.based_video', { metoo: ev.affected, pay: ev.wouldPay }) : web ? t('read.based_web', { sources: web.sources.length, metoo: ev.affected, pay: ev.wouldPay }) : t('read.based', { metoo: ev.affected, pay: ev.wouldPay })} {t('read.wrong')}</p>
      </footer>

      <div className="pr-go">
        <button type="button" className="o1act" onClick={onBegin}><Icon name={again ? 'check' : 'arrow'} size={22} />{again ? t('action.close') : t('read.begin')}</button>
      </div>
    </div>
  );
}
