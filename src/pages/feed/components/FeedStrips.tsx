/**
 * @module pages/feed/components/FeedStrips.tsx
 * The two sideways rows between feed posts: people to follow and popular shorts.
 */
import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { useFollow } from '@/hooks/useFollow';
import type { PopularProfile } from '@/types';
import type { PopularVideo } from '@/utils/feedStrips';
import { formatCompactNumber } from '@/utils/localeFormatter';

const PROFILE_LIMIT = 11;
const ARROW =
  'absolute top-1/2 z-10 hidden h-[34px] w-[34px] -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-black/70 opacity-0 shadow-md transition group-hover:opacity-100 focus-visible:opacity-100 md:flex dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer';

/** Title and a sideways scrolling row. A mouse gets arrows while it is over the row. */
function Strip({
  title,
  className,
  rowClassName,
  children,
}: {
  title: string;
  className: string;
  rowClassName: string;
  children: ReactNode;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const move = (direction: 1 | -1) => {
    const row = rowRef.current;
    row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' });
  };
  return (
    <section aria-label={title} className={className}>
      <h3 className="text-[16px] leading-[21px] font-semibold text-black max-sm:hidden dark:text-[#f8fafc]">
        {title}
      </h3>
      <div className="group relative max-sm:-mx-3">
        <div ref={rowRef} className={`no-scrollbar flex overflow-x-auto ${rowClassName}`}>
          {children}
        </div>
        <button type="button" onClick={() => move(-1)} aria-label={`${title}: scroll left`} className={`${ARROW} -left-2`}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => move(1)} aria-label={`${title}: scroll right`} className={`${ARROW} -right-2`}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

export function PopularProfilesStrip({
  profiles,
  onOpenProfile,
}: {
  profiles: PopularProfile[];
  onOpenProfile?: (userId: string, username?: string) => void;
}) {
  const { isFollowing, isFollowPending, setFollowing } = useFollow();
  return (
    <Strip
      title="Popular profiles"
      className="mt-[63px] mb-[52px] sm:-mt-2.5 sm:mb-[41px]"
      rowClassName="gap-4 max-sm:px-4 sm:mt-6 sm:gap-[22.5px]"
    >
      {profiles.slice(0, PROFILE_LIMIT).map((person) => {
        const following = isFollowing(person.id, person.following);
        return (
          <div
            key={person.id}
            className="relative h-[128px] w-[99px] shrink-0 overflow-hidden rounded-[25px] bg-white sm:h-[214px] sm:w-[165.5px] dark:bg-[#0b0f1a]"
          >
            <button
              type="button"
              onClick={() => onOpenProfile?.(person.id, person.name)}
              aria-label={`Open ${person.name}'s profile`}
              className="absolute inset-0 flex flex-col items-center px-2 pt-[27px] text-black sm:pt-[29px] dark:text-[#f8fafc] cursor-pointer"
            >
              <img src={person.avatar || defaultAvatar} alt="" className="absolute inset-0 h-full w-full object-cover [clip-path:inset(0_0_26px)]" />
              <span className="absolute inset-x-0 bottom-0 h-[100px] bg-linear-to-b from-white/0 to-white to-[70.27%] sm:h-[167px] dark:from-[#0b0f1a]/0 dark:to-[#0b0f1a]" />
              <img
                src={person.avatar || defaultAvatar}
                alt=""
                className="relative h-[38px] w-[38px] shrink-0 rounded-full bg-[#f2eefd] object-cover shadow-[0_4px_4px_rgba(0,0,0,0.25)] outline-[1.5px] outline-white sm:h-[79px] sm:w-[79px] dark:outline-[#374151]"
              />
              <span className="relative mt-[5px] max-w-full truncate text-[12px] leading-[15px] font-semibold sm:mt-[9px] sm:text-[14px] sm:leading-[18px] sm:font-bold">
                {person.name}
              </span>
              <span className="relative max-w-full truncate text-[8px] leading-[10px] font-semibold opacity-60 sm:mt-1.5 sm:text-[12px] sm:leading-4">
                {person.followersCount ? `${formatCompactNumber(person.followersCount)} Follower` : person.followers}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFollowing(person.id, !following)}
              disabled={isFollowPending(person.id)}
              className={`absolute bottom-2 left-[18px] inline-flex h-[22px] w-[65px] items-center justify-center gap-0.5 rounded-full border text-[12px] font-bold disabled:opacity-60 sm:bottom-[13.4px] sm:left-[30px] sm:h-[36.8px] sm:w-[108.7px] sm:text-[15px] cursor-pointer ${
                following
                  ? 'border-black/15 bg-[#f2f2f2] text-slate-800 dark:border-white/15 dark:bg-[#111827] dark:text-slate-200'
                  : 'border-white bg-[#5f03ff] pr-[3px] text-white sm:justify-start sm:pr-0 sm:pl-[15px] hover:bg-[#4900cc] dark:border-[#374151] dark:text-[#f8fafc]'
              }`}
            >
              {following ? (
                'Following'
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5 sm:h-[19px] sm:w-[19px]" strokeWidth={2} aria-hidden="true" /> Follow
                </>
              )}
            </button>
          </div>
        );
      })}
    </Strip>
  );
}

export function PopularVideosStrip({
  videos,
  onOpenShort,
}: {
  videos: PopularVideo[];
  onOpenShort: (index: number) => void;
}) {
  return (
    <Strip
      title="Popular Videos"
      className="mt-9 mb-3.5 sm:-mt-[13px] sm:mb-[26px]"
      rowClassName="gap-[18px] max-sm:px-1 sm:mt-5 sm:gap-[27.6px]"
    >
      {videos.map((video) => (
        <button
          key={video.id}
          type="button"
          onClick={() => onOpenShort(video.index)}
          aria-label={`Play short by ${video.creator}`}
          className="h-[253px] w-[184px] shrink-0 overflow-hidden rounded-[25px] bg-[#d9d9d9] sm:h-[511px] sm:w-[291px] dark:bg-[#1e293b] cursor-pointer"
        >
          {video.picture ? (
            <img src={video.picture} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <video src={`${video.file}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
          )}
        </button>
      ))}
    </Strip>
  );
}
