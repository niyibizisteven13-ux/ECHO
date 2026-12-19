'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, Feed } from '@/ui/Feed';
import { Icon } from '@/ui/Icon';
import { useProblems } from '@/ui/hooks';

/** One post, like Instagram: the post on top, more posts under it. */
export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const posts = useProblems();
  const p = posts.find((x) => x.id === id);
  if (!p) return <div className="e-empty"><b>Not found</b><Link href="/" className="e-btn sm">Home</Link></div>;
  return (
    <div className="f-page">
      <header className="f-top">
        <Link href="/" className="f-back" aria-label="Back"><Icon name="back" size={22} /></Link>
        <h1 className="f-brand sm">Report</h1>
      </header>
      <Card p={p} />
      <h2 className="f-more">More</h2>
      <Feed posts={posts.filter((x) => x.id !== id)} />
    </div>
  );
}
