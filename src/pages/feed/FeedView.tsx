/**
 * @module pages/feed/FeedView.tsx
 * Home feed: story row, the list of posts and the two rows between them.
 */
import { Fragment, useMemo, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { formatDistanceToNow } from 'date-fns';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { useAppSelector } from '@/store/hooks';
import type { FeedPost, PopularProfile, ShortItem, StoryItem } from '@/types';
import { EmptyState } from '@/components/common';
import { useIsSmallPhone } from '@/hooks/useIsPhone';
import { popularVideos, stripIndex, STRIPS_AFTER } from '@/utils/feedStrips';
import { PopularProfilesStrip, PopularVideosStrip } from './components/FeedStrips';
import { PostCard } from './components/PostCard';

interface FeedViewProps {
  stories: StoryItem[];
  posts: FeedPost[];
  popularProfiles: PopularProfile[];
  shorts: ShortItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  searchQuery: string;
  onClearSearch: () => void;
  onOpenStory: (idx: number) => void;
  onOpenShort: (index: number) => void;
  onOpenPostModal: (post: FeedPost) => void;
  onToggleLike: (postId: string) => void;
  onOpenCreateStory: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  onSharePost?: (post: FeedPost) => void;
  onSelectHashtag?: (tag: string) => void;
}

export function FeedView({
  stories,
  posts,
  popularProfiles,
  shorts,
  isLoading,
  isError,
  onRetry,
  searchQuery,
  onClearSearch,
  onOpenStory,
  onOpenShort,
  onOpenPostModal,
  onToggleLike,
  onOpenCreateStory,
  onOpenProfile,
  onSharePost,
  onSelectHashtag,
}: FeedViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const stripsAfter = STRIPS_AFTER[useIsSmallPhone() ? 'phone' : 'web'];
  const videos = useMemo(() => popularVideos(shorts), [shorts]);
  const [seenStoryIds, setSeenStoryIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('infliq_seen_stories');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [syncedAt] = useState(() => Date.now());
  const storiesScrollRef = useRef<HTMLDivElement>(null);
  const { ref: feedSentinelRef, inView: feedBottomReached } = useInView({ threshold: 0.2 });
  const relativeUpdatedLabel = formatDistanceToNow(syncedAt, { addSuffix: false });

  const scrollStoriesPrev = () => {
    storiesScrollRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
  };

  const scrollStoriesNext = () => {
    storiesScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  const emptyState = isLoading
    ? { title: 'Loading…' }
    : isError
      ? {
          title: 'Could not load this feed',
          description: 'Check your connection and try again.',
          actionLabel: 'Try again',
          onAction: onRetry,
        }
      : searchQuery
        ? {
            title: `No posts match “${searchQuery}”`,
            actionLabel: 'Clear search',
            onAction: onClearSearch,
          }
        : {
            title: 'No posts yet',
            description: 'Follow creators or create your first post to see updates in your feed.',
          };

  return (
    <div className="mx-auto w-full max-w-[776px] px-3 py-4 sm:px-5 xl:max-w-none xl:px-0 xl:pt-[35px]">
      {/* Stories Strip */}
      <section className="group relative mb-5 xl:mb-8">
        <div
          ref={storiesScrollRef}
          className="no-scrollbar flex items-center gap-[11px] overflow-x-auto pb-1.5 max-sm:-mx-3 max-sm:scroll-px-[23px] max-sm:px-[23px]"
        >
          {/* Add yours Story Tile */}
          <div className="w-[99px] shrink-0">
            <button
              type="button"
              onClick={onOpenCreateStory}
              className="flex h-[128px] w-[99px] flex-col items-center rounded-[25px] bg-white pt-[19px] shadow-[0_4px_4px_rgba(0,0,0,0.15)] transition hover:ring-2 hover:ring-[#5f03ff]/40 dark:bg-[#1e293b] cursor-pointer"
            >
              <div className="relative">
                {authUser?.avatar ? (
                  <img
                    src={authUser.avatar}
                    alt={authUser.name || authUser.username}
                    className="h-[61px] w-[61px] rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-[61px] w-[61px] items-center justify-center rounded-full bg-[#5f03ff]/15 text-base font-bold text-[#5f03ff]">
                    {(authUser?.name || authUser?.username || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-[8px] left-1/2 -translate-x-1/2 inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-white bg-[#5f03ff] text-white dark:border-[#1e293b]">
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </div>
              <span className="mt-[18px] text-[12px] leading-4 font-medium text-black dark:text-[#f8fafc]">
                Add yours
              </span>
            </button>
          </div>

          {stories.map((story, idx) => {
            const isSeen = Boolean(seenStoryIds[story.id]);
            const handleLabel = `@${(story.username || story.name).replace(/^@/, '').replace(/\s+/g, '').toLowerCase()}`;
            return (
              <div key={story.id} className="w-[99px] shrink-0">
                <button
                  type="button"
                  aria-label={`Open story from ${handleLabel}`}
                  title={handleLabel}
                  onClick={() => {
                    setSeenStoryIds((prev) => {
                      const next = { ...prev, [story.id]: true };
                      try {
                        localStorage.setItem('infliq_seen_stories', JSON.stringify(next));
                      } catch {
                        // ignore storage quota
                      }
                      return next;
                    });
                    onOpenStory(idx);
                  }}
                  className={`group relative h-[128px] w-[99px] overflow-hidden rounded-[25px] cursor-pointer ${isSeen ? '' : 'p-[3px]'}`}
                  style={
                    isSeen
                      ? undefined
                      : {
                          backgroundImage:
                            'linear-gradient(180deg, #e7fb05 0%, #7d7f80 50%, #1303fc 100%)',
                        }
                  }
                >
                  <div className="relative h-full w-full overflow-hidden rounded-[22px] bg-gradient-to-br from-[#5f03ff]/20 via-[#3b82f6]/15 to-[#111827]">
                    {story.image && (
                      <img
                        src={story.image}
                        alt=""
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    )}
                    <img
                      src={story.avatar || defaultAvatar}
                      alt=""
                      className="absolute top-[7px] left-[7px] h-9 w-9 rounded-full border-2 border-white object-cover bg-white"
                    />
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={scrollStoriesPrev}
          aria-label="Scroll stories left"
          className="hidden md:flex absolute top-1/2 -left-2 z-10 -translate-y-1/2 h-[34px] w-[34px] items-center justify-center rounded-full border border-black/10 bg-white shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 dark:border-white/15 dark:bg-[#111827] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4 text-black/70 dark:text-white" />
        </button>

        <button
          type="button"
          onClick={scrollStoriesNext}
          aria-label="Scroll stories right"
          className={`${stories.length > 5 ? 'hidden md:flex' : 'hidden'} absolute top-1/2 -right-[17px] z-10 -translate-y-1/2 h-[34px] w-[34px] items-center justify-center rounded-full border border-black/10 bg-white shadow-md transition hover:scale-105 dark:border-[#374151] dark:bg-[#1e293b] cursor-pointer`}
        >
          <ChevronRight className="h-4 w-4 text-black/70 dark:text-white" />
        </button>
      </section>

      {/* Main Feed Stream */}
      <div className="space-y-[23px] sm:space-y-[33px]">
        {posts.length === 0 ? (
          <EmptyState {...emptyState} />
        ) : (
          posts.map((post, i) => (
            <Fragment key={post.id}>
              <PostCard
                post={post}
                onOpenPostModal={onOpenPostModal}
                onToggleLike={onToggleLike}
                onOpenProfile={onOpenProfile}
                onSharePost={onSharePost}
                onSelectHashtag={onSelectHashtag}
              />
              {!searchQuery && popularProfiles.length > 0 && i === stripIndex(stripsAfter.profiles, posts.length) && (
                <PopularProfilesStrip profiles={popularProfiles} onOpenProfile={onOpenProfile} />
              )}
              {!searchQuery && videos.length > 0 && i === stripIndex(stripsAfter.videos, posts.length) && (
                <PopularVideosStrip videos={videos} onOpenShort={onOpenShort} />
              )}
            </Fragment>
          ))
        )}

        <div
          ref={feedSentinelRef}
          className="py-2 text-center text-[11.5px] text-[#8e8e93] dark:text-slate-500"
        >
          {feedBottomReached ? `Feed synced · ${relativeUpdatedLabel}` : 'Scroll for more updates'}
        </div>
      </div>
    </div>
  );
}
