import type { Metadata } from 'next';
import { PRIVACY } from '@/lib/legal';
import { Policy } from '@/ui/Policy';

export const metadata: Metadata = { title: 'Privacy · Echo' };
export default function Privacy() {
  return <Policy eyebrow="Privacy" title="Your data, and what Echo does with it." parts={PRIVACY} other={{ href: '/terms', label: 'Terms' }} />;
}
