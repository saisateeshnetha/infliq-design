/**
 * @module layouts/RightRailView.tsx
 * Shared application shell and layout component (RightRailView).
 */
import { useFollow } from '@/hooks/useFollow';
import { Plus, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS, MEDIA } from '@/constants/media';
import { asList, toPerson } from '@/utils/apiShapes';
import {
  useGetAnalyticsOverviewQuery,
  useGetFollowersListQuery,
  useGetSocialStatsQuery,
} from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import type { FollowRequest, PopularProfile } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';

const RAIL_DIVIDER = 'border-t border-dashed border-[#bdbdbd] dark:border-[#1e293b]';

function ConfettiAcceptedBadge() {
  return (
    <span className="relative inline-flex h-[36px] shrink-0 items-center justify-center rounded-[8px] border border-[#d0d5dd] bg-white px-[14px] text-[14px] font-semibold text-[#1d2939] dark:border-[#374151] dark:bg-[#1e293b] dark:text-[#f8fafc]">
      <span className="pointer-events-none absolute -top-1 left-2 h-1.5 w-1.5 rotate-45 rounded-[1px] bg-[#ff049f]" />
      <span className="pointer-events-none absolute top-1 -left-1 h-1 w-1 rounded-full bg-[#22c55e]" />
      <span className="pointer-events-none absolute -bottom-1 left-3 h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
      <span className="pointer-events-none absolute -top-1 right-2 h-1.5 w-1.5 rotate-12 rounded-[1px] bg-[#facc15]" />
      <span className="pointer-events-none absolute bottom-0 right-1 h-1 w-1 rounded-full bg-[#5f03ff]" />
      Accepted
    </span>
  );
}

/** The signed-in user's real follower count and post views; hidden until loaded. */
function AudienceCard() {
  const userId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const { data: stats } = useGetSocialStatsQuery(userId, { skip: !userId });
  const { data: followersData } = useGetFollowersListQuery(userId, { skip: !userId });
  const { data: overview } = useGetAnalyticsOverviewQuery(undefined, { skip: !userId });
  if (stats?.followersCount === undefined) return null;
  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const followers = asList(followersData?.followers).slice(0, 8).map(toPerson);
  const views = overview?.analytics?.totalViews as number | undefined;
  return (
    <section className="mt-[19px] h-[146px] rounded-[20px] bg-[#d9d9d9]/30 px-[18px] pt-[11px] dark:bg-[#0d121e]">
      {followers.length > 0 && (
        <div className="flex -space-x-4 overflow-hidden">
          {followers.map((f) => (
            <img
              key={f.id}
              src={f.avatar}
              alt=""
              className="h-[54px] w-[54px] rounded-full border-3 border-white object-cover dark:border-[#1e293b]"
            />
          ))}
        </div>
      )}
      <div className="mt-[5px] flex items-baseline gap-[9px]">
        <span className="text-[31px] leading-[40px] font-bold text-black dark:text-[#f8fafc]">
          {compact.format(stats.followersCount)}
        </span>
        <span className="text-[17px] font-bold text-black/40 dark:text-[#f8fafc]/40">
          {stats.followersCount === 1 ? 'Follower' : 'Followers'}
        </span>
      </div>
      {views !== undefined && (
        <p className="-mt-px text-[16px] leading-[21px] font-semibold text-black dark:text-[#f8fafc]">
          {compact.format(Number(views))} views on your content
        </p>
      )}
    </section>
  );
}

interface RightRailViewProps {
  requests: FollowRequest[];
  popularProfiles: PopularProfile[];
  onAcceptRequest: (id: string) => void;
  onDeclineRequest: (id: string) => void;
  onToggleFollow: (id: string) => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  onViewAllRequests: () => void;
  onViewAllProfiles?: () => void;
}

export function RightRailView({
  requests,
  popularProfiles,
  onAcceptRequest,
  onDeclineRequest,
  onToggleFollow,
  onOpenProfile,
  onViewAllRequests,
  onViewAllProfiles,
}: RightRailViewProps) {
  const { isFollowPending } = useFollow();
  const pendingCount = requests.filter((r) => !r.accepted && r.status !== 'accepted').length;
  const visibleRequests = requests.slice(0, 3);

  return (
    <aside className="no-scrollbar sticky top-[82px] hidden xl:block max-h-[calc(100vh-82px)] w-[27.95%] shrink-0 overflow-y-auto pt-[29px] pr-[22px] pb-[21px] pl-[32px]">
      {/* Friend Requests */}
      <section>
        <div className="mb-[11px] flex items-center gap-[14px]">
          <h3 className="text-[16px] leading-[22px] font-bold text-black dark:text-[#f8fafc]">Requests</h3>
          {pendingCount > 0 && (
            <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#ff049f] px-1 text-[10px] font-bold text-white">
              {String(pendingCount).padStart(2, '0')}
            </span>
          )}
        </div>

        <div className="space-y-[22px]">
          {visibleRequests.length === 0 && (
            <p className="text-[14px] leading-[18px] text-[#979797] dark:text-[#9ca3af]">No new requests</p>
          )}
          {visibleRequests.map((req) => (
            <div key={req.id} className="flex h-[38px] items-center justify-between gap-[17px]">
              <button
                type="button"
                onClick={() => onOpenProfile?.(req.userId || req.id, req.name)}
                className="flex min-w-0 items-center gap-[17px] text-left hover:opacity-80 cursor-pointer"
              >
                <img
                  src={req.avatar || defaultAvatar}
                  alt={req.name}
                  className="h-[38px] w-[38px] shrink-0 rounded-full object-cover bg-[#f2eefd]"
                />
                <p className="line-clamp-2 text-[14px] leading-[18px] font-light text-[#666666] dark:text-[#9ca3af]">
                  <span className="font-semibold text-black dark:text-[#f8fafc]">{req.name}</span>{' '}
                  {req.action}
                </p>
              </button>

              {req.status === 'accepted' || req.accepted ? (
                <ConfettiAcceptedBadge />
              ) : (
                <div className="flex shrink-0 items-center gap-[17px]">
                  <button
                    type="button"
                    onClick={() => onAcceptRequest(req.id)}
                    className="h-[38px] rounded-[8px] border border-[#d0d5dd] bg-white px-[14px] text-[14px] font-semibold text-[#1d2939] shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition hover:border-[#5f03ff] hover:text-[#5f03ff] dark:border-[#374151] dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclineRequest(req.id)}
                    aria-label="Decline request"
                    className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-[8px] border border-[#d0d5dd] bg-white text-[#1d2939] shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition hover:bg-black/5 dark:border-[#374151] dark:bg-[#1e293b] dark:text-[#f8fafc] dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onViewAllRequests}
          className="mt-4 block w-full pr-[90px] text-center text-[14px] leading-[18px] font-bold text-black/67 transition hover:text-[#5f03ff] dark:text-[#f8fafc]/67 dark:hover:text-[#a78bfa] cursor-pointer"
        >
          View all
        </button>
      </section>

      <div className={`mt-[14px] mb-[13px] ${RAIL_DIVIDER}`} />

      {/* Popular Profiles */}
      <section>
        <h3 className="mb-[30px] text-[16px] leading-[21px] font-bold text-black dark:text-[#f8fafc]">
          Popular Profiles
        </h3>
        <div className="space-y-[22px]">
          {popularProfiles.map((prof) => (
            <div key={prof.id} className="flex h-[38px] items-center justify-between gap-[17px]">
              <button
                type="button"
                onClick={() => onOpenProfile?.(prof.id, prof.name)}
                className="flex min-w-0 items-center gap-[18.5px] text-left cursor-pointer hover:opacity-80"
              >
                <img
                  src={prof.avatar || defaultAvatar}
                  alt={prof.name}
                  className="h-[38px] w-[38px] shrink-0 rounded-full object-cover bg-[#f2eefd]"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-[14px] leading-[18px] font-semibold text-black dark:text-[#f8fafc]">
                    <span className="truncate">{prof.name}</span>
                    {prof.verified && <VerifiedBadge size={14} />}
                  </p>
                  <p className="truncate text-[12px] leading-4 font-medium text-black/60 dark:text-[#f8fafc]/60">
                    {prof.location}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onToggleFollow(prof.id)}
                disabled={isFollowPending(prof.id)}
                className={`disabled:opacity-60 inline-flex h-[29px] min-w-[68px] shrink-0 items-center justify-center gap-px rounded-full px-[7px] text-[12px] font-bold transition cursor-pointer ${
                  prof.following
                    ? 'border border-black/15 bg-black/5 text-slate-800 dark:border-white/15 dark:bg-[#111827] dark:text-slate-200'
                    : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
                }`}
              >
                {prof.following ? (
                  'Following'
                ) : (
                  <>
                    <Plus className="h-[14px] w-[14px]" strokeWidth={2.6} aria-hidden="true" /> Follow
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onViewAllProfiles || onViewAllRequests}
          className="mt-[22px] block w-full pr-[2px] text-center text-[14px] leading-[18px] font-bold text-black/67 transition hover:text-[#5f03ff] dark:text-[#f8fafc]/67 dark:hover:text-[#a78bfa] cursor-pointer"
        >
          View all
        </button>
      </section>

      <div className={`mt-[17px] ${RAIL_DIVIDER}`} />

      <AudienceCard />

      <div className={`mt-[27px] mb-[23px] ${RAIL_DIVIDER}`} />

      {/* Charity Promo Banner */}
      <section className="relative h-[191px] overflow-hidden rounded-[18px] bg-[#767678] text-white">
        <img
          src={MEDIA.charityBg}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-75 grayscale"
        />
        {/* Vertical magenta + olive-gold split ribbons matching Figma charity card */}
        <div className="absolute inset-y-0 right-[15.5%] w-[16.6%] bg-[#b4004a]" />
        <div className="absolute inset-y-0 right-0 w-[15.5%] bg-[#98841d]" />
        <img
          src={MEDIA.charityChild}
          alt=""
          className="pointer-events-none absolute right-0 bottom-0 h-[178px] w-[138px] object-contain object-bottom grayscale contrast-110"
        />
        <div className="relative z-10 flex h-full w-[67%] flex-col justify-between py-5 pl-[18px]">
          <p className="max-w-[231px] text-[24px] leading-[28px] font-semibold">
            You have the power to <span className="font-black text-[#ffe600]">CHANGE</span>{' '}
            someone’s life today.
          </p>
          <span className="inline-flex h-[31px] w-[33px] items-center justify-center rounded-full border border-white bg-[#ff0379] shadow-xs text-white">
            <FigmaIcon src={FIGMA_ICONS.heartFilledPink} mode="mask" className="h-4 w-4" />
          </span>
        </div>
      </section>
    </aside>
  );
}
