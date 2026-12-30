/**
 * @module pages/profile/components/HighlightStories.tsx
 * Story picker used when creating or editing a highlight, and the slides shown when one is opened.
 */
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { mapApiPost } from '@/hooks/controllers/useFeedController';
import { asList } from '@/utils/apiShapes';
import { useGetArchivedStoriesQuery, useGetStoriesQuery } from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import type { FeedPost } from '@/types';
import { ListStatus } from '@/components/common/ui';

export function HighlightStoryPicker({
  storyIds,
  onChange,
  saved = [],
}: {
  storyIds: string[];
  onChange: (ids: string[]) => void;
  /** Stories already in the highlight; some may since have been deleted. */
  saved?: FeedPost[];
}) {
  const { data, isLoading, isError } = useGetArchivedStoriesQuery();
  const { data: activeData } = useGetStoriesQuery();
  const myId = useAppSelector((s) => s.auth.user?.id);
  const active = asList(activeData?.stories)
    .map(mapApiPost)
    .filter((s) => Boolean(myId) && s.authorId === myId);
  const archived = asList(data?.stories).map(mapApiPost);
  const stories = [
    ...new Map([...saved, ...active, ...archived].map((s) => [s.id, s] as const)).values(),
  ];

  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-black dark:text-slate-200">
        Stories · {storyIds.length} selected
      </p>
      <ListStatus
        loading={isLoading}
        error={isError}
        empty={stories.length === 0}
        emptyText="Post a story first, then add it to a highlight."
      />
      <div className="grid max-h-60 grid-cols-4 gap-2 overflow-y-auto">
        {stories.map((s) => {
          const selected = storyIds.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={selected}
              aria-label={s.caption || `Story from ${s.timeAgo}`}
              onClick={() =>
                onChange(selected ? storyIds.filter((x) => x !== s.id) : [...storyIds, s.id])
              }
              className={`aspect-square overflow-hidden rounded-xl border-2 bg-[#f2eefd] cursor-pointer dark:bg-[#5f03ff]/20 ${
                selected ? 'border-[#5f03ff]' : 'border-transparent'
              }`}
            >
              {s.images[0] ? (
                <img src={s.images[0]} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="line-clamp-3 p-1 text-[10px] text-black dark:text-white">
                  {s.caption || s.timeAgo}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const ARROW =
  'absolute top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/60 text-white hover:bg-black/80 cursor-pointer';

export function HighlightSlides({
  title,
  image,
  stories = [],
}: {
  title: string;
  image: string;
  stories?: FeedPost[];
}) {
  const [index, setIndex] = useState(0);
  const story = stories[index];
  const video = story?.media?.find((m) => m.kind === 'video');
  const picture = story ? story.images[0] : image;

  return (
    <div className="relative">
      {stories.length > 1 && (
        <div className="flex gap-1 px-3 pt-2" aria-label={`Story ${index + 1} of ${stories.length}`}>
          {stories.map((s, i) => (
            <span key={s.id} className={`h-[3px] flex-1 rounded-full ${i <= index ? 'bg-white' : 'bg-white/30'}`} />
          ))}
        </div>
      )}
      <div className="relative mt-2 flex h-[min(520px,calc(100dvh-160px))] items-center justify-center bg-black">
        {video?.cdn_url ? (
          <video
            key={story.id}
            src={video.cdn_url}
            poster={picture || undefined}
            controls
            autoPlay
            muted
            playsInline
            className="h-full w-full object-contain"
          />
        ) : picture ? (
          <img src={picture} alt={story?.caption || title} className="h-full w-full object-contain" />
        ) : (
          <p className="p-6 text-center text-sm font-semibold">{story?.caption || title}</p>
        )}
        {index > 0 && (
          <button type="button" aria-label="Previous story" onClick={() => setIndex(index - 1)} className={`left-2 ${ARROW}`}>
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {index < stories.length - 1 && (
          <button type="button" aria-label="Next story" onClick={() => setIndex(index + 1)} className={`right-2 ${ARROW}`}>
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
      {story?.caption && <p className="p-4 text-xs text-slate-200">{story.caption}</p>}
    </div>
  );
}
