import Link from 'next/link';
import { StateScreen } from '@/ui/StateScreen';

export const metadata = { title: 'Not found · Echo' };

/** Any address Echo doesn't know, or a post that was removed. */
export default function NotFound() {
  return (
    <StateScreen icon="compass" title="Page not found"
      text="This link may be old, or the post was removed."
      action={<Link href="/" className="e-btn pri">Go home</Link>}
      more={{ href: '/discover', label: 'Discover' }} />
  );
}
