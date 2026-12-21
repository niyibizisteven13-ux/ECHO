'use client';
import { useEffect } from 'react';
import { useT } from '@/i18n';
import { StateScreen } from '@/ui/StateScreen';

/** A screen crashed. Nothing on the phone is lost: drafts, posts and Solve progress stay saved. */
export default function ScreenError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  // Only the short code goes to the console: never post text or personal data.
  useEffect(() => { console.error('Tornship screen error', error.digest ?? error.name); }, [error]);
  return (
    <StateScreen icon="alert" title={t('error.title')}
      text={t('error.text')}
      action={<button type="button" className="e-btn pri" onClick={reset}>{t('action.try_again')}</button>}
      more={{ href: '/', label: t('action.go_home') }} />
  );
}
