/**
 * @module views/community/CommunityDirectoryView.tsx
 * Community module view component (CommunityDirectoryView).
 */
import { useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  Search,
  Star,
  Calendar,
  Briefcase,
  Gem,
  Orbit,
  Factory,
  Landmark,
  Sprout,
  FlaskConical,
  Compass,
  Laptop,
  X,
} from 'lucide-react';
import defaultAvatar from '../../assets/default-avatar.svg';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { FIGMA_ICONS } from '../../models/MediaModel';
import { useGetCommunityMembersQuery } from '../../services/infliqApi';
import { useAppSelector } from '../../store/hooks';
import type { useCommunityController } from '../../controllers/useCommunityController';
import type { CommunityItem } from '../../types';
import { FigmaIcon } from '../components/FigmaIcon';
import { ThemeToggle } from '../components/ThemeToggle';

function CategoryBadge({ item }: { item: CommunityItem }) {
  if (item.iconSrc && item.fullIcon) {
    return (
      <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white bg-white shadow-md dark:border-[#111827]">
        <img src={item.iconSrc} alt="" className="h-full w-full rounded-full object-contain" />
      </div>
    );
  }

  if (item.iconSrc) {
    return (
      <div
        className={`flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white shadow-md dark:border-[#111827] ${
          item.badgeBg || 'bg-white'
        }`}
      >
        <img src={item.iconSrc} alt="" className="h-7 w-7 object-contain" />
      </div>
    );
  }

  const lucideCls = 'h-7 w-7';
  return (
    <div
      className={`flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white shadow-md dark:border-[#111827] ${
        item.badgeBg || 'bg-[#f2eefd] text-[#5f03ff]'
      }`}
    >
      {item.lucideIcon === 'briefcase' && <Briefcase className={lucideCls} />}
      {item.lucideIcon === 'gem' && <Gem className={lucideCls} />}
      {item.lucideIcon === 'orbit' && <Orbit className={lucideCls} />}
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
  isDark?: boolean;
  onToggleTheme?: () => void;
  onOpenNotifications?: () => void;
  onOpenMyProfile?: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  suggestedProfiles?: Array<{ id: string; name: string; avatar?: string }>;
}

export function CommunityDirectoryView({
  community,
  isDark = false,
  onToggleTheme,
  onOpenNotifications,
  onOpenMyProfile,
  onOpenProfile,
  suggestedProfiles = [],
}: CommunityDirectoryViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [membersTarget, setMembersTarget] = useState<{ id: string; name: string } | null>(null);
  const [quickFilter, setQuickFilter] = useState<'default' | 'joined' | 'bookmarked'>('default');
  const visibleDirectory = community.filteredDirectory.filter((c) => {
    if (quickFilter === 'joined') return c.joined;
    if (quickFilter === 'bookmarked') return c.bookmarked;
    return true;
  });
  const { data: membersData } = useGetCommunityMembersQuery(membersTarget?.id || '', {
    skip: !membersTarget?.id,
  });
  const apiMembers = Array.isArray(membersData?.members)
    ? (membersData.members as Array<Record<string, unknown>>)
    : [];
  const regions = ['All Regions', 'San Francisco Bay Area', 'INDIA', 'USA', 'UK', 'AUS', 'CHINA', 'JAPAN'];

  return (
    <div className="min-h-screen bg-[#f9fafb] text-black transition-colors dark:bg-[#0b0f1a] dark:text-[#f8fafc]">
      {/* Standalone Directory Top Bar matching community_view_all.png */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 bg-[#f9fafb]/95 px-6 py-4 backdrop-blur dark:bg-[#0b0f1a]/95">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => community.setViewMode('home')}
            aria-label="Back to Community home"
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border border-[#e5e5ea] bg-white text-black shadow-xs transition hover:bg-neutral-50 dark:border-white/15 dark:bg-[#111827] dark:text-white dark:hover:bg-[#2a2845] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-[20px] font-bold text-black dark:text-white">Communities</h1>
        </div>

        {/* Center Segmented Pill Filter */}
        <div className="flex flex-wrap items-center divide-x divide-[#e4e4ec] rounded-[12px] border border-[#d0d5dd] bg-white px-2 py-1.5 shadow-xs dark:divide-white/10 dark:border-white/15 dark:bg-[#111827]">
          <div className="flex items-center gap-2 px-3 py-1">
            <select
              value={community.countryFilter}
              onChange={(e) => community.setCountryFilter(e.target.value)}
              className="bg-transparent text-[13px] font-medium text-black outline-none dark:bg-[#111827] dark:text-white cursor-pointer"
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <MapPin className="h-4 w-4 text-[#737373]" />
          </div>

          <button
            type="button"
            onClick={() =>
              setQuickFilter((f) =>
                f === 'default' ? 'joined' : f === 'joined' ? 'bookmarked' : 'default'
              )
            }
            className="hidden sm:flex items-center gap-2 px-3 py-1 text-[13px] font-medium text-[#737373] transition hover:text-black dark:text-slate-300 dark:hover:text-white cursor-pointer"
          >
            <span>
              {quickFilter === 'joined'
                ? 'Joined only'
                : quickFilter === 'bookmarked'
                  ? 'Bookmarked'
                  : 'Default filter'}
            </span>
            <Star
              className={`h-4 w-4 ${
                quickFilter !== 'default' ? 'fill-[#5f03ff] text-[#5f03ff]' : ''
              }`}
            />
          </button>

          <div className="hidden md:flex items-center gap-2 px-3 py-1 text-[13px] text-[#737373] dark:text-slate-300">
            <Calendar className="h-4 w-4" />
            <input
              type="text"
              value={community.searchTerm}
              onChange={(e) => community.setSearchTerm(e.target.value)}
              placeholder="Search groups..."
              className="w-28 bg-transparent text-[13px] text-black outline-none placeholder:text-[#737373] dark:text-white"
            />
          </div>

          <div className="px-2.5 py-1 text-black dark:text-white">
            <Search className="h-4 w-4" />
          </div>
        </div>

        {/* Right Theme + Bell + Avatar */}
        <div className="flex items-center gap-3">
          {onToggleTheme && <ThemeToggle isDark={isDark} onToggle={onToggleTheme} compact />}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#efefef] text-black dark:bg-[#111827] dark:text-white cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[19px] w-[17px]" />
            <span className="absolute top-[8px] right-[9px] h-2 w-2 rounded-full bg-[#ff049f]" />
          </button>
          <button
            type="button"
            onClick={onOpenMyProfile}
            aria-label="Open profile"
            className="h-[40px] w-[40px] overflow-hidden rounded-full bg-[#f2eefd] ring-2 ring-transparent transition hover:ring-[#5f03ff] cursor-pointer"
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
      <div className="mx-auto w-full max-w-[1680px] px-6 py-4">
        {visibleDirectory.length === 0 ? (
          <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
            <p className="text-sm font-semibold text-black dark:text-white">
              No communities match your filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try switching regions or clearing the search box.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
          {visibleDirectory.map((c) => (
            <article
              key={c.id}
              className="overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-[#111827]"
            >
              <div className="relative h-[163px] overflow-hidden rounded-[16px] bg-gradient-to-br from-[#5f03ff]/15 to-[#3b82f6]/15 dark:from-[#5f03ff]/20 dark:to-[#16132b]">
                {c.image ? (
                  <img src={c.image} alt={c.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Orbit className="h-8 w-8 text-[#5f03ff]/60 dark:text-[#b794ff]/60" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => community.toggleBookmarkDirectory(c.id)}
                  aria-label="Bookmark community"
                  className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm cursor-pointer"
                >
                  <FigmaIcon
                    src={c.bookmarked ? FIGMA_ICONS.heartFilledPink : FIGMA_ICONS.heartOutline}
                    mode={c.bookmarked ? 'mask' : 'img'}
                    className={`h-4 w-4 ${c.bookmarked ? 'text-[#ff0475]' : ''}`}
                  />
                </button>
              </div>

              {/* Centered Overlapping Circular Category Icon */}
              <div className="-mt-10 relative z-10 flex justify-center">
                <CategoryBadge item={c} />
              </div>

              {/* Bottom 2-column footer: Title/Country Left | Avatars+18+ & Join Pill Right */}
              <div className="mt-3 flex items-end justify-between gap-2 pt-1">
                <div className="min-w-0">
                  <h2 className="truncate text-[14.5px] font-bold text-black dark:text-white">
                    {c.name}
                  </h2>
                  <p className="mt-1.5 text-[11px] font-semibold tracking-wide text-[#5f03ff] uppercase dark:text-[#b794ff]">
                    {c.country}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <div className="flex items-center -space-x-2">
                    {c.members.map((m, idx) => {
                      const matched = suggestedProfiles[idx % Math.max(1, suggestedProfiles.length)];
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
                            className="h-6 w-6 rounded-full border border-white object-cover dark:border-[#111827]"
                          />
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setMembersTarget({ id: c.id, name: c.name })}
                      aria-label={`View members of ${c.name}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white bg-[#eef0ff] text-[9px] font-bold text-[#5f03ff] transition hover:scale-110 dark:border-[#111827] cursor-pointer"
                    >
                      {c.extraCount}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => community.toggleJoinDirectory(c.id)}
                    className={`h-[34px] rounded-full px-6 text-[12px] font-semibold transition cursor-pointer ${
                      c.joined
                        ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                        : 'bg-black text-white hover:bg-neutral-800 dark:bg-[#5f03ff] dark:hover:bg-[#4900cc]'
                    }`}
                  >
                    {c.joined ? 'Joined' : 'Join'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        )}
      </div>

      {membersTarget && (
        <div
          onClick={() => setMembersTarget(null)}
          className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[420px] rounded-[24px] bg-white p-5 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
          >
            <div className="mb-4 flex items-center justify-between border-b border-black/10 pb-3 dark:border-white/10">
              <h3 className="text-base font-bold text-black dark:text-white">
                {membersTarget.name} · Members
              </h3>
              <button
                type="button"
                onClick={() => setMembersTarget(null)}
                aria-label="Close members modal"
                className="rounded-full p-1 text-slate-500 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
              {apiMembers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No members found yet.
                </p>
              ) : (
                apiMembers.map((m, i) => {
                  const id = String(m.id || m.userId || i);
                  const name = String(m.name || m.username || 'Member');
                  const username = String(m.username || '');
                  const avatar = resolveMediaUrl(String(m.avatar || ''), true);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setMembersTarget(null);
                        onOpenProfile?.(id, name);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <img
                        src={avatar || defaultAvatar}
                        alt={name}
                        className="h-10 w-10 rounded-full object-cover bg-[#f2eefd]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-black dark:text-white">
                          {name}
                        </p>
                        {username && (
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            @{username}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
