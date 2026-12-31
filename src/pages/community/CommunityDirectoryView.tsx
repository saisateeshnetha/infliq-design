/**
 * @module pages/community/CommunityDirectoryView.tsx
 * Community module view component (CommunityDirectoryView).
 */
import { useState } from 'react';
import {
  ArrowLeft,
  Search,
  Star,
  MapPin,
  Briefcase,
  Gem,
  UsersRound,
  Factory,
  Landmark,
  Sprout,
  FlaskConical,
  Compass,
  Laptop,
} from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { useAppSelector } from '@/store/hooks';
import type { useCommunityController } from '@/hooks/controllers/useCommunityController';
import type { CommunityItem } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { UnreadDot } from '@/components/notifications/UnreadDot';
import { CommunityDetailsModal } from '@/pages/community/components/CommunityDetailsModal';
import { CommunityMembersModal } from '@/pages/community/components/CommunityMembersModal';

function CategoryBadge({ item }: { item: CommunityItem }) {
  if (item.iconSrc && item.fullIcon) {
    return (
      <div className="flex h-[86px] w-[86px] items-center justify-center rounded-full border-[3px] border-white bg-white dark:border-[#111827]">
        <img src={item.iconSrc} alt="" className="h-full w-full rounded-full object-contain" />
      </div>
    );
  }

  if (item.iconSrc) {
    return (
      <div
        className={`flex h-[86px] w-[86px] items-center justify-center rounded-full border-[3px] border-white dark:border-[#111827] ${
          item.badgeBg || 'bg-white dark:bg-[#1e293b]'
        }`}
      >
        <img src={item.iconSrc} alt="" className="h-7 w-7 object-contain" />
      </div>
    );
  }

  const lucideCls = 'h-8 w-8';
  return (
    <div
      className={`flex h-[86px] w-[86px] items-center justify-center rounded-full border-[3px] border-white dark:border-[#111827] ${
        item.badgeBg || 'bg-[#f2eefd] text-[#5f03ff] dark:bg-[#1e293b] dark:text-[#a78bfa]'
      }`}
    >
      {item.lucideIcon === 'briefcase' && <Briefcase className={lucideCls} />}
      {item.lucideIcon === 'gem' && <Gem className={lucideCls} />}
      {(!item.lucideIcon || item.lucideIcon === 'orbit') && <UsersRound className={lucideCls} />}
      {item.lucideIcon === 'factory' && <Factory className={lucideCls} />}
      {item.lucideIcon === 'landmark' && <Landmark className={lucideCls} />}
      {item.lucideIcon === 'sprout' && <Sprout className={lucideCls} />}
      {item.lucideIcon === 'flask' && <FlaskConical className={lucideCls} />}
      {item.lucideIcon === 'compass' && <Compass className={lucideCls} />}
      {item.lucideIcon === 'laptop' && <Laptop className={lucideCls} />}
    </div>
  );
}

interface CommunityDirectoryViewProps {
  community: ReturnType<typeof useCommunityController>;
  onOpenNotifications?: () => void;
  onOpenMyProfile?: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  suggestedProfiles?: Array<{ id: string; name: string; avatar?: string }>;
}

export function CommunityDirectoryView({
  community,
  onOpenNotifications,
  onOpenMyProfile,
  onOpenProfile,
  suggestedProfiles = [],
}: CommunityDirectoryViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [membersTarget, setMembersTarget] = useState<{ id: string; name: string } | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const details = community.directory.find((c) => c.id === detailsId);
  const [quickFilter, setQuickFilter] = useState<'default' | 'joined' | 'bookmarked'>('default');
  const visibleDirectory = community.filteredDirectory.filter((c) => {
    if (quickFilter === 'joined') return c.joined;
    if (quickFilter === 'bookmarked') return c.bookmarked;
    return true;
  });

  return (
    <div className="min-h-screen bg-white bg-linear-to-b from-[#efefef] to-white to-[264px] text-black dark:bg-none transition-colors dark:bg-[#0b0f1a] dark:text-[#f8fafc]">
      {/* Standalone Directory Top Bar matching community_view_all.png */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 bg-[#efefef]/95 px-[22px] pt-6 pb-[17px] backdrop-blur max-sm:pt-4 dark:bg-[#0b0f1a]/95">
        <div className="flex items-center gap-[19px]">
          <button
            type="button"
            onClick={() => community.setViewMode('home')}
            aria-label="Back to Community home"
            className="inline-flex h-[43px] w-[43px] items-center justify-center rounded-[10px] border border-[#e5e5e5] bg-white text-black transition hover:bg-neutral-50 dark:border-white/15 dark:bg-[#111827] dark:text-white dark:hover:bg-[#2a2845] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-[20px] leading-6 font-medium text-[#3e3e3e] dark:text-white">Communities</h1>
        </div>

        {/* Region, list filter and search */}
        <div className="flex h-[43px] w-full min-w-0 items-center rounded-[10px] border border-[#c8c8c8] bg-white text-[14px] text-black max-lg:order-last lg:w-[604px] dark:border-white/15 dark:bg-[#111827] dark:text-white">
          <label className="relative flex h-full min-w-0 flex-1 items-center max-sm:hidden">
            <select
              aria-label="Region"
              value={community.countryFilter}
              onChange={(e) => community.setCountryFilter(e.target.value)}
              className="h-full w-full cursor-pointer appearance-none truncate bg-transparent pr-10 pl-[19px] outline-none dark:[&>option]:bg-[#111827]"
            >
              {community.regions.map((region) => (
                <option key={region}>{region}</option>
              ))}
            </select>
            <MapPin className="pointer-events-none absolute right-3.5 h-[18px] w-[18px]" />
          </label>
          <button
            type="button"
            onClick={() =>
              setQuickFilter((f) => (f === 'default' ? 'joined' : f === 'joined' ? 'bookmarked' : 'default'))
            }
            className="flex h-full flex-1 items-center justify-between gap-2 border-[#c8c8c8] px-3.5 sm:border-l dark:border-white/15 cursor-pointer"
          >
            {quickFilter === 'joined' ? 'Joined only' : quickFilter === 'bookmarked' ? 'Bookmarked' : 'Default filter'}
            <Star className={`h-[18px] w-[18px] shrink-0 ${quickFilter !== 'default' ? 'fill-[#5f03ff] text-[#5f03ff]' : ''}`} />
          </button>
          <label className="flex h-full min-w-0 flex-1 items-center gap-2 border-l border-[#c8c8c8] px-3.5 dark:border-white/15">
            <input
              type="text"
              value={community.searchTerm}
              onChange={(e) => community.setSearchTerm(e.target.value)}
              placeholder="Search groups"
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-black dark:placeholder:text-white"
            />
            <Search className="h-[19px] w-[19px] shrink-0" strokeWidth={2.4} />
          </label>
        </div>

        {/* Bell and picture */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-[#dedede] text-black dark:bg-[#111827] dark:text-white cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[19px] w-[17px]" />
            <UnreadDot className="absolute top-[8px] right-[9px]" />
          </button>
          <button
            type="button"
            onClick={onOpenMyProfile}
            aria-label="Open profile"
            className="h-[43px] w-[43px] overflow-hidden rounded-full bg-[#f2eefd] ring-2 ring-transparent transition hover:ring-[#5f03ff] cursor-pointer"
          >
            <img
              src={authUser?.avatar || defaultAvatar}
              alt={authUser?.name || authUser?.username || 'Profile'}
              className="h-full w-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* 5-Column Directory Grid matching community_view_all.png */}
      <div className="mx-auto w-full max-w-[1728px] px-[22px] pb-6">
        {visibleDirectory.length === 0 ? (
          <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
            <p className="text-sm font-semibold text-black dark:text-white">
              No communities match your filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try another filter or clear the search box.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-[21px] gap-y-3.5">
          {visibleDirectory.map((c) => (
            <article
              key={c.id}
              className="overflow-hidden min-h-[328px] rounded-[20px] border border-[#dcdcdc] bg-white p-5 transition hover:shadow-md dark:border-white/10 dark:bg-[#111827]"
            >
              <div className="relative h-[163px] overflow-hidden rounded-[18px] bg-gradient-to-br from-[#5f03ff]/15 to-[#3b82f6]/15 dark:from-[#5f03ff]/20 dark:to-[#16132b]">
                <button
                  type="button"
                  onClick={() => setDetailsId(c.id)}
                  aria-label={`About ${c.name}`}
                  className="block h-full w-full cursor-pointer"
                >
                  {c.image ? (
                    <img src={c.image} alt={c.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center">
                      <UsersRound className="h-8 w-8 text-[#5f03ff]/60 dark:text-[#b794ff]/60" />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => community.toggleBookmarkDirectory(c.id)}
                  aria-label="Bookmark community"
                  className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm dark:bg-[#1e293b] cursor-pointer"
                >
                  <FigmaIcon
                    src={c.bookmarked ? FIGMA_ICONS.heartFilledPink : FIGMA_ICONS.heartOutline}
                    mode={c.bookmarked ? 'mask' : 'img'}
                    className={`h-4 w-4 ${c.bookmarked ? 'text-[#ff0475]' : 'dark:brightness-200'}`}
                  />
                </button>
              </div>

              {/* Centered Overlapping Circular Category Icon */}
              <div className="relative z-10 -mt-[54px] flex justify-center">
                <CategoryBadge item={c} />
              </div>

              {/* Bottom 2-column footer: Title/Country Left | Avatars+18+ & Join Pill Right */}
              <div className="mt-1.5 flex items-stretch justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-[18px] leading-[30px] font-bold text-[#1b2559] dark:text-white">
                    <button
                      type="button"
                      onClick={() => setDetailsId(c.id)}
                      className="max-w-full truncate hover:text-[#5f03ff] dark:hover:text-[#b794ff] cursor-pointer"
                    >
                      {c.name}
                    </button>
                  </h2>
                  <p className="mt-[21px] text-[14px] leading-6 font-bold text-[#4318ff] uppercase dark:text-[#b794ff]">
                    {c.country}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-[13px]">
                  <div className="flex items-center -space-x-3.5">
                    {c.members.map((m, idx) => {
                      const matched = c.memberPeople?.length
                        ? c.memberPeople[idx]
                        : suggestedProfiles[idx % Math.max(1, suggestedProfiles.length)];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => matched && onOpenProfile?.(matched.id, matched.name)}
                          aria-label={matched ? `View ${matched.name}` : 'View member profile'}
                          className="rounded-full transition hover:scale-110 hover:z-10 cursor-pointer"
                        >
                          <img
                            src={m || defaultAvatar}
                            alt={matched?.name || ''}
                            className="h-8 w-8 rounded-full border-2 border-white object-cover dark:border-[#111827]"
                          />
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setMembersTarget({ id: c.id, name: c.name })}
                      aria-label={`View members of ${c.name}`}
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border-2 border-white bg-[#e0e4f3] px-1 text-[10px] font-bold text-[#4318ff] transition hover:scale-110 dark:border-[#111827] cursor-pointer"
                    >
                      {c.extraCount}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => community.toggleJoinDirectory(c.id)}
                    className={`h-[34px] w-24 rounded-full text-[14px] font-medium transition cursor-pointer ${
                      c.joined || c.requested
                        ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                        : 'bg-black text-white hover:bg-neutral-800 dark:bg-[#5f03ff] dark:hover:bg-[#4900cc]'
                    }`}
                  >
                    {c.joined ? 'Joined' : c.requested ? 'Requested' : 'Join'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        )}
      </div>

      {details && (
        <CommunityDetailsModal
          community={details}
          onClose={() => setDetailsId(null)}
          onToggleJoin={() => community.toggleJoinDirectory(details.id)}
          onShowMembers={() => {
            setDetailsId(null);
            setMembersTarget({ id: details.id, name: details.name });
          }}
        />
      )}

      {membersTarget && (
        <CommunityMembersModal
          community={membersTarget}
          onClose={() => setMembersTarget(null)}
          onOpenProfile={onOpenProfile}
        />
      )}
    </div>
  );
}
