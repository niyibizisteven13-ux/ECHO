'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, Feed } from '@/ui/Feed';
import { Empty, TopBar } from '@/ui/TopBar';
import { useProblems } from '@/ui/hooks';

/** One post, like Instagram: the post on top, more posts under it. */
export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const posts = useProblems();
  const p = posts.find((x) => x.id === id);
  if (!p) return <><TopBar title="Post" /><Empty icon="search" title="Post not found" text="It may have been removed."><Link href="/" className="y-link">Go to Home</Link></Empty></>;
  return (
    <div className="f-page">
      <TopBar title="Post" />
      <Card p={p} />
      <h2 className="f-more">More</h2>
      <Feed posts={posts.filter((x) => x.id !== id)} />
    </div>
  );
}
