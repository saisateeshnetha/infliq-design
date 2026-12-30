/**
 * @module pages/videos/components/ShortSlide.tsx
 * One full-height short: video or picture, with the phone overlay (creator, caption, actions) on it.
 */
import { useState } from 'react';
import { Play } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { PostMusic } from '@/components/common/PostMusic';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { EngagementBar } from '@/components/engagement/EngagementBar';
import { useRepost } from '@/hooks/useRepost';
import type { EngagementControls, ShortItem } from '@/types';
import { ShortVideo } from './ShortVideo';

interface ShortSlideProps {
  short: ShortItem;
  controls: EngagementControls;
  shares: number;
  active: boolean;
  paused: boolean;
  muted: boolean;
  loop: boolean;
  isOwn: boolean;
  following: boolean;
  followDisabled: boolean;
  onTogglePlay: () => void;
  onEnded: () => void;
  onSoundBlocked: () => void;
  onOpenProfile: () => void;
  onFollow: () => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onMore: () => void;
}

export function ShortSlide({
  short: s,
  controls,
  shares,
  active,
  paused,
  muted,
  loop,
  isOwn,
  following,
  followDisabled,
  onTogglePlay,
  onEnded,
  onSoundBlocked,
  onOpenProfile,
  onFollow,
  onLike,
  onComment,
  onShare,
  onMore,
}: ShortSlideProps) {
  const { reposted, reposts, toggleRepost } = useRepost(s);
  const [captionOpen, setCaptionOpen] = useState(false);
  // The tags are shown on their own after the text.
  const caption = s.caption
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return (
    <>
      {s.streamUrl ? (
        <>
          <ShortVideo
            streamUrl={s.streamUrl}
            fallbackUrl={s.fallbackUrl}
            poster={s.image || undefined}
            active={active}
            paused={paused}
            muted={muted}
            loop={loop}
            onTap={onTogglePlay}
            onEnded={onEnded}
            onSoundBlocked={onSoundBlocked}
          />
          {active && paused && (
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label="Play short"
              className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm cursor-pointer"
            >
              <Play className="h-6 w-6 fill-white" />
            </button>
          )}
        </>
      ) : s.image ? (
        <img src={s.image} alt={s.caption} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5f03ff]/25 via-[#16132b] to-[#0b0f1a] p-8 text-center">
          <p className="text-sm font-medium text-white/80">{s.caption || 'Short'}</p>
        </div>
      )}

      {/* Phone overlay */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-transparent via-40% to-transparent sm:hidden" />
      <div className="absolute right-[18px] bottom-[calc(76px+env(safe-area-inset-bottom))] sm:hidden">
        <EngagementBar
          layout="vertical"
          onMedia
          likes={s.likes}
          liked={s.liked}
          commentsCount={s.comments}
          reposts={reposts}
          reposted={reposted}
          shares={shares}
          hideLikes={controls.hideLikeCount}
          hideShares={controls.hideShareCount}
          hideComments={controls.commentsDisabled}
          onLike={onLike}
          onComment={onComment}
          onRepost={toggleRepost}
          onShare={onShare}
          onMore={onMore}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(75px+env(safe-area-inset-bottom))] pr-[84px] pl-[29px] text-white max-[359px]:pl-4 sm:hidden [&_button]:pointer-events-auto">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer hover:opacity-85"
          >
            <img
              src={s.avatar || defaultAvatar}
              alt={s.creator}
              className="h-[42px] w-[42px] shrink-0 rounded-full border-2 border-white bg-white object-cover"
            />
            <span className="truncate text-[13px] font-black">{s.creator}</span>
            {s.verified && (
              <span className="-ml-1.5 inline-flex shrink-0">
                <VerifiedBadge size={14} />
              </span>
            )}
          </button>
          {!isOwn && (
            <button
              type="button"
              onClick={onFollow}
              disabled={followDisabled}
              className="inline-flex h-[27px] shrink-0 items-center gap-0.5 rounded-full border border-white bg-[#5f03ff] px-2.5 text-[12px] font-bold text-white disabled:opacity-60 cursor-pointer"
            >
              {!following && <FigmaIcon src={FIGMA_ICONS.plusSolid} mode="mask" className="-ml-1.5 h-5 w-5" />}
              {following ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCaptionOpen((open) => !open)}
          aria-expanded={captionOpen}
          className={`mt-3 w-full text-left text-[13px] leading-[17px] font-medium wrap-anywhere ${
            captionOpen ? 'no-scrollbar block max-h-[40dvh] overflow-y-auto' : 'line-clamp-2'
          }`}
        >
          {caption && <span className="mr-2.5">{caption}</span>}
          <span className="font-black">{s.hashtag}</span>
        </button>
        {s.audio && active && (
          <div className="mt-2">
            <PostMusic audio={s.audio} onMedia />
          </div>
        )}
      </div>
      {s.audio && active && (
        <div className="absolute inset-x-4 bottom-4 hidden sm:block">
          <PostMusic audio={s.audio} onMedia />
        </div>
      )}
    </>
  );
}
