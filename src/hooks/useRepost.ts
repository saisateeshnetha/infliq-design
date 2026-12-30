/**
 * @module hooks/useRepost.ts
 * Repost and undo repost, with the count that belongs to it.
 */
import { useSyncRepostMutation } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setReposted } from '@/store/slices/feedSlice';
import { runOrUndo } from '@/utils/apiShapes';

export function useRepost(post: { id: string; reposts: number; reposted?: boolean } | null | undefined) {
  const dispatch = useAppDispatch();
  const [syncRepost, { isLoading }] = useSyncRepostMutation();
  const id = post?.id ?? '';
  const saved = Boolean(post?.reposted);
  const reposted = useAppSelector((s) => s.feed.repostOverrides[id]) ?? saved;

  return {
    reposted,
    reposts: (post?.reposts ?? 0) + Number(reposted) - Number(saved),
    toggleRepost: () => {
      if (!id || isLoading) return;
      const next = !reposted;
      dispatch(setReposted({ postId: id, reposted: next }));
      void runOrUndo(
        syncRepost({ postId: id, undo: !next }),
        () => dispatch(setReposted({ postId: id, reposted: !next })),
        next ? 'Could not repost' : 'Could not undo your repost',
        next ? 'Reposted' : 'Repost removed'
      );
    },
  };
}
