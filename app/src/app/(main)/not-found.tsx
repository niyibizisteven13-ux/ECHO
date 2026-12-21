import Link from 'next/link';
import { t } from '@/i18n';
import { StateScreen } from '@/ui/StateScreen';

export const metadata = { title: 'Not found · Tornship' };

/** Any address Echo doesn't know, or a post that was removed. */
export default function NotFound() {
  return (
    <StateScreen icon="compass" title={t('notfound.title')}
      text={t('notfound.text')}
      action={<Link href="/" className="e-btn pri">{t('action.go_home')}</Link>}
      more={{ href: '/discover', label: t('tab.discover') }} />
  );
}
