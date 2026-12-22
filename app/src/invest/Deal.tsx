'use client';
import { useState } from 'react';
import { agreementText, DEAL_LABEL, dealLines, kigaliDay, nextStep, STEP_LABEL, steps, type Terms } from '@/brain/deal';
import { useT } from '@/i18n';
import { setOfferStep, type Offer } from '@/lib/offers';
import { Icon } from '@/ui/Icon';

/** The deal on a pitch: the founder's terms, or Oasis's pick for the stage, in checkable numbers. */
export function DealTerms({ amount, terms, founder, why }: { amount: number; terms: Terms; founder: boolean; why?: string }) {
  const t = useT();
  return (
    <section className="iv-sec" aria-labelledby="iv-deal">
      <h2 id="iv-deal">{t('deal.title')}</h2>
      <p className="iv-deal"><span className="iv-pill">{founder ? t('deal.founder') : t('deal.oasis')}</span><b>{DEAL_LABEL[terms.kind]}</b></p>
      <ul className="iv-list">{dealLines(amount, terms).map((l) => <li key={l}>{l}</li>)}</ul>
      {!founder && why && <p className="iv-muted">{why}</p>}
    </section>
  );
}

/**
 * Where a money offer stands, as the backer records it: one tap for what happened, each step dated.
 * From "Founder said yes" on, a plain agreement to fill in and sign. Nothing here moves money.
 */
export function DealTrack({ postId, title, uses, units, offer }: { postId: string; title: string; uses: string[]; units: string; offer: Offer }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const terms = offer.terms ?? { kind: 'gift' as const };
  const at = offer.step ?? 'sent';
  const list = steps(terms.kind);
  const next = nextStep(terms.kind, at);
  const reached = (s: string) => !!offer.log?.[s as keyof typeof offer.log];
  const agreed = at !== 'no' && at !== 'sent';
  const doc = agreementText({ title, amount: offer.amount ?? 0, uses, terms, date: offer.log?.yes ?? offer.at, units });
  const tap = (s: typeof at) => setOfferStep(postId, offer.at, s, Date.now());
  const copy = () => navigator.clipboard?.writeText(doc).then(() => setCopied(true), () => {});
  const share = () => { if (navigator.share) void navigator.share({ title: 'Agreement', text: doc }).catch(() => {}); else copy(); };

  return (
    <section className="iv-sec" aria-labelledby="iv-track">
      <h2 id="iv-track">{t('deal.track')}</h2>
      <ol className="iv-track">
        {(at === 'no' ? (['sent', 'no'] as const) : list).map((s) => (
          <li key={s} className={reached(s) ? '' : 'todo'}>
            <span aria-hidden="true">{reached(s) ? <Icon name="check" size={18} /> : null}</span>
            <span>{STEP_LABEL[s]}</span>
            {offer.log?.[s] ? <time dateTime={new Date(offer.log[s]!).toISOString()}>{kigaliDay(offer.log[s]!)}</time> : <span />}
          </li>
        ))}
      </ol>
      {next && (
        <div className="iv-next" role="group" aria-label={t('deal.next')}>
          <button type="button" className="e-btn pri wide" onClick={() => tap(next)}>{STEP_LABEL[next]}</button>
          {at === 'sent' && <button type="button" className="e-btn wide" onClick={() => tap('no')}>{t('deal.said_no')}</button>}
        </div>
      )}
      <p className="iv-muted">{t('deal.record')}</p>

      {agreed && (
        <div aria-labelledby="iv-agree">
          <h2 id="iv-agree" style={{ marginTop: 'var(--space-5)' }}>{t('deal.agreement')}</h2>
          <pre className="iv-doc" tabIndex={0} aria-label={t('deal.agreement')}>{doc}</pre>
          <div className="iv-row">
            <button type="button" className="e-btn sm" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={16} />{copied ? t('deal.copied') : t('deal.copy')}</button>
            <button type="button" className="e-btn sm" onClick={share}><Icon name="share" size={16} />{t('deal.share')}</button>
          </div>
          <p className="iv-muted">{t('deal.agreement_note')}</p>
        </div>
      )}
    </section>
  );
}
