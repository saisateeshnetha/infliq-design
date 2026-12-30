/**
 * @module hooks/useFollow.ts
 * Who the signed-in user follows. Every screen uses it, so all buttons agree about one person.
 */
import { useMemo } from 'react';
import { useStore } from 'react-redux';
import { useGetFollowingListQuery, useSyncFollowProfileMutation } from '@/services/api';
import type { RootState } from '@/store';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setFollowed, setFollowPending } from '@/store/slices/feedSlice';
import { asList, runOrUndo, toPerson } from '@/utils/apiShapes';

export function useFollow() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const myId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const choices = useAppSelector((s) => s.feed.followedOverrides);
  const pending = useAppSelector((s) => s.feed.followPending);
  const { data } = useGetFollowingListQuery(myId, { skip: !myId });
  const [syncFollow] = useSyncFollowProfileMutation();
  const savedIds = useMemo(() => new Set(asList(data?.following).map((f) => toPerson(f).id)), [data]);

  return {
    /** `listed` is what the list being shown says, used until the user chooses. */
    isFollowing: (id: string, listed = false) => choices[id] ?? (savedIds.has(id) || listed),
    isFollowPending: (id: string) => Boolean(pending[id]),
    setFollowing: (id: string, next: boolean) => {
      // Read from the store: fast clicks arrive before the disabled button is drawn.
      if (!id || store.getState().feed.followPending[id]) return;
      dispatch(setFollowPending({ profileId: id, pending: true }));
      dispatch(setFollowed({ profileId: id, following: next }));
      void runOrUndo(
        syncFollow({ profileId: id, unfollow: !next }),
        () => dispatch(setFollowed({ profileId: id, following: !next })),
        next ? 'Could not follow this profile' : 'Could not unfollow this profile'
      ).finally(() => dispatch(setFollowPending({ profileId: id, pending: false })));
    },
  };
}
