'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, Feed } from '@/ui/Feed';
import { Tile } from '@/ui/Tile';
import dynamic from 'next/dynamic';
import { Empty, TopBar } from '@/ui/TopBar';
import { useProblems } from '@/ui/hooks';

// Only a video post shows what Oasis read, so it loads when needed.
const VideoRead = dynamic(() => import('@/ui/VideoRead').then((m) => m.VideoRead), { ssr: false });

/** One post, like Instagram: the post on top, more posts under it. */
export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const posts = useProblems();
  const p = posts.find((x) => x.id === id);
  if (!p) return <><TopBar title="Post" /><Empty icon="search" title="Post not found" text="It may have been removed."><Link href="/" className="y-link">Go to Home</Link></Empty></>;
  const others = posts.filter((x) => x.id !== id);
  return (
    <div className="f-page pd">
      <TopBar title="Post" />
      <div className="pd-one"><Card p={p} full />{p.media?.kind === 'embed' && <VideoRead id={p.id} url={p.media.embed.url} />}</div>
      <h2 className="f-more">More</h2>
      <div className="pd-feed"><Feed posts={others} /></div>
      <div className="g-grid pd-grid">{others.map((x) => <Tile key={x.id} p={x} />)}</div>
    </div>
  );
}
