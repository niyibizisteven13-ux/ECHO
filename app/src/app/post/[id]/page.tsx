'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Icon } from '@/ui/Icon';
import { Reel } from '@/ui/Reel';
import { useProblems } from '@/ui/hooks';

/** Opening a report opens the reel at that report; swipe for the next one. */
export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const posts = useProblems();
  if (!posts.some((p) => p.id === id)) return <div className="e-empty"><b>Not found</b><Link href="/" className="e-btn sm">Home</Link></div>;
  return (
    <>
      <h1 className="e-sr">Report</h1>
      <Reel posts={posts} startId={id} top={<Link href="/" className="r-back" aria-label="Back"><Icon name="back" size={22} /></Link>} />
    </>
  );
}
