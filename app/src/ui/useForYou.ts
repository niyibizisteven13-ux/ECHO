'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Account } from '@/accounts/types';
import { useLocal } from '@/lib/bus';
import type { StoredProblem } from '@/lib/problems';
import { loadSeen, rankForYou } from '@/lib/rank';

/** A post this phone just made goes straight to the top, like your own post on Instagram. */
const OWN_NEW = 2 * 60 * 1000;
const ownNew = (p: StoredProblem, now: number) => !p.sample && !p.source && now - p.at < OWN_NEW;

/**
 * "For you" is ranked once when Home opens and then holds still while the person scrolls: taps never reorder it.
 * New posts from others wait behind a "New posts" button; refresh ranks again. `null` until the phone's data is read.
 */
export function useForYou(posts: StoredProblem[], account: Account | null) {
  const ready = useLocal(() => true, false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [fresh, setFresh] = useState(0);

  const rank = useCallback(() => rankForYou(posts, { topics: (account?.topics ?? []) as string[], area: account?.area, seen: loadSeen(), now: Date.now() }).map((p) => p.id), [posts, account]);

  useEffect(() => {
    if (!ready) return;
    /* eslint-disable react-hooks/set-state-in-effect -- the order needs the phone's data, read after load */
    if (!order) { setOrder(rank()); return; }
    const now = Date.now();
    const known = new Set(order);
    const added = posts.filter((p) => !known.has(p.id));
    const mineNow = added.filter((p) => ownNew(p, now)).map((p) => p.id);
    if (mineNow.length) setOrder([...mineNow, ...order]);
    setFresh(added.length - mineNow.length);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [ready, posts, order, rank]);

  const refresh = useCallback(() => { setOrder(rank()); setFresh(0); }, [rank]);
  const byId = new Map(posts.map((p) => [p.id, p]));
  const shown = order ? order.map((id) => byId.get(id)).filter((p): p is StoredProblem => !!p) : null;
  return { shown, fresh, refresh };
}
