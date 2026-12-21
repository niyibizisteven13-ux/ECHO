import type { Metadata } from 'next';
import { TERMS } from '@/lib/legal';
import { Policy } from '@/ui/Policy';

export const metadata: Metadata = { title: 'Terms · Echo' };
export default function Terms() {
  return <Policy eyebrow="Terms" title="Using Echo, in plain words." parts={TERMS} other={{ href: '/privacy', label: 'Privacy' }} />;
}
