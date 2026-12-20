'use client';
import { useT } from '@/i18n';
import { StateScreen } from '@/ui/StateScreen';

/** Shown when there is no connection and this screen was never opened on this phone. */
export default function Offline() {
  const t = useT();
  return (
    <StateScreen icon="globe" title={t('offline.title')}
      text={t('offline.text')}
      action={<button type="button" className="e-btn pri" onClick={() => location.reload()}>{t('action.try_again')}</button>}
      more={{ href: '/', label: t('action.open_home') }} />
  );
}
