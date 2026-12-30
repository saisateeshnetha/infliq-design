/**
 * @module pages/explore/components/HashtagPostsModal.tsx
 * Posts for one hashtag with follow and unfollow.
 */
import { useState } from 'react';
import { useFollowHashtagMutation, useGetHashtagPostsQuery } from '@/services/api';
import { asList, runAction } from '@/utils/apiShapes';
import { mapApiPost } from '@/hooks/controllers/useFeedController';
import type { FeedPost } from '@/types';
import { ListStatus, ModalShell, PRIMARY_BTN } from '@/components/common/ui';

interface HashtagPostsModalProps {
  tag: string;
  initiallyFollowing?: boolean;
  onClose: () => void;
  onOpenPost?: (post: FeedPost) => void;
}

export function HashtagPostsModal({ tag, initiallyFollowing = false, onClose, onOpenPost }: HashtagPostsModalProps) {
  const slug = tag.replace(/^#/, '');
  const { data, isLoading, isError } = useGetHashtagPostsQuery(slug);
  const [followHashtag, { isLoading: saving }] = useFollowHashtagMutation();
  const [following, setFollowing] = useState(initiallyFollowing);
  const posts = asList(data?.posts).map(mapApiPost);

  return (
    <ModalShell title={`#${slug}`} onClose={onClose}>
      <button
        type="button"
        disabled={saving}
        onClick={async () => {
          const ok = await runAction(
            followHashtag({ tag: slug, unfollow: following }),
            following ? `Unfollowed #${slug}` : `Following #${slug}`,
            'Could not update hashtag'
          );
          if (ok) setFollowing(!following);
        }}
        className={`${PRIMARY_BTN} mb-4`}
      >
        {following ? 'Unfollow' : 'Follow hashtag'}
      </button>
      <ListStatus loading={isLoading} error={isError} empty={posts.length === 0} emptyText="No posts with this hashtag yet." />
      <div className="grid grid-cols-3 gap-2">
        {posts.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              onClose();
              onOpenPost?.(p);
            }}
            className="aspect-square overflow-hidden rounded-xl bg-[#5f03ff]/10 p-0 text-xs text-black dark:text-white cursor-pointer"
          >
            {p.images[0] ? (
              <img src={p.images[0]} alt={p.caption} className="h-full w-full object-cover" />
            ) : (
              <span className="line-clamp-4 p-2">{p.caption || 'Post'}</span>
            )}
          </button>
        ))}
      </div>
    </ModalShell>
  );
}
