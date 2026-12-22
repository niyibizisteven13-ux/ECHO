'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { follows } from '@/accounts/account';
import { strength } from '@/lib/problems';
import { EchoMark } from '@/ui/EchoMark';
import { Feed, FeedSkeleton } from '@/ui/Feed';
import { Icon } from '@/ui/Icon';
import { useForYou } from '@/ui/useForYou';
import { useT } from '@/i18n';
import { useAccount, useMineAll, useProblems } from '@/ui/hooks';
import { Topics } from '@/ui/Topics';

// The right column shows only on laptops and fills from phone data, so it downloads after the feed.
// Pull to refresh is for touch screens; it downloads after the feed.
const Pull = dynamic(() => import('@/ui/Pull').then((m) => m.Pull), { ssr: false });
const HomeSide = dynamic(() => import('@/ui/HomeSide').then((m) => m.HomeSide), { ssr: false });

/** Home, like Instagram: the 17 Global Goals as topics on top (tap one to see its posts), then a feed of problem posts. "Following" shows my topics and area; "Proven" puts the strongest evidence first; "Pitches" shows ideas that need backing. */
/** Posts by Pros: earned Pro accounts and invited contributors, under their own name. */
const isPro = (p: { source?: { pro?: boolean; contributor?: boolean } }) => !!(p.source?.pro || p.source?.contributor);

export default function Home() {
  const posts = useProblems();
  const account = useAccount();
  const mine = useMineAll(posts);
  const t = useT();
  // For you: ranked once for this visit (topics, area, new, seen), held still while scrolling; refresh ranks again.
  const forYou = useForYou(posts, account);
  const [tab, setTab] = useState<'new' | 'following' | 'proven' | 'pitch' | 'pros'>('new');
  // /?feed=pros opens the Pros section (linked from the Professional dashboard).
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the address once after load
  useEffect(() => { if (new URLSearchParams(location.search).get('feed') === 'pros') setTab('pros'); }, []);
  const canFollow = !!account && (account.topics.length > 0 || !!account.area);
  const hasPitch = posts.some((p) => p.pitch);
  const [goal, setGoal] = useState<string | null>(null);
  // The words that sort posts into goals download on the first tap of a topic.
  const [goalsOf, setGoalsOf] = useState<((p: (typeof posts)[number]) => string[]) | null>(null);
  const pick = (id: string | null) => {
    setGoal(id);
    if (id && !goalsOf) void import('@/lib/goalMatch').then((m) => setGoalsOf(() => m.goalsOf));
  };
  const byTab = tab === 'pros' ? posts.filter(isPro) : tab === 'new' ? (forYou.shown ?? []) : tab === 'pitch' ? posts.filter((p) => p.pitch) : tab === 'following' ? posts.filter((p) => follows(account, p)) : [...posts].sort((a, b) => strength(b, mine(b.id)) - strength(a, mine(a.id)));
  const shown = goal ? (goalsOf ? byTab.filter((p) => goalsOf(p).includes(goal)) : []) : byTab;
  const waiting = tab === 'new' && !forYou.shown;
  const refresh = () => { forYou.refresh(); setTab('new'); window.scrollTo({ top: 0 }); };
  return (
    <div className="hm-wrap">
    <div className="f-page">
      <header className="f-top">
        <h1 className="f-brand"><EchoMark size={28} />Tornship</h1>
        <div className="f-tabs" role="group" aria-label="Feed">
          <button type="button" aria-pressed={tab === 'new'} onClick={() => setTab('new')}>For you</button>
          {canFollow && <button type="button" aria-pressed={tab === 'following'} onClick={() => setTab('following')}>Following</button>}
          <button type="button" aria-pressed={tab === 'proven'} onClick={() => setTab('proven')}>Proven</button>
          <button type="button" aria-pressed={tab === 'pros'} onClick={() => setTab('pros')}>Pros</button>
          {hasPitch && <button type="button" aria-pressed={tab === 'pitch'} onClick={() => setTab('pitch')}>Pitches</button>}
        </div>
      </header>
      <Pull onRefresh={refresh} />
      {forYou.fresh > 0 && tab === 'new' && (
        <button type="button" className="f-newp" onClick={refresh}><Icon name="up" size={16} />{t('feed.new_posts')}</button>
      )}
      <Topics goal={goal} onGoal={pick} />
      {tab === 'pros' && <p className="f-pros"><b>Pros</b> earned it: posts, proof, answers and problems solved, checked by Tornship. <Link href="/pro">How to become Pro</Link></p>}
      {waiting ? <FeedSkeleton label={t('feed.loading')} /> : <Feed posts={shown} intro={tab === 'new' && !goal} />}
    </div>
    <HomeSide />
    </div>
  );
}
