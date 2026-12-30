/**
 * @module pages/settings/sections/FollowingListSection.tsx
 * Following, followers and sent requests.
 */
import { useFollow } from '@/hooks/useFollow';
import { Search } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function FollowingListSection({ panel }: { panel: SettingsPanelState }) {
  const {
    ctrl,
    followSearch,
    setFollowSearch,
    followTab,
    setFollowTab,
    followSortMode,
    setFollowSortMode,
    filteredFollowing,
    showSaved,
    toggleFollowAccount,
    onOpenProfile,
  } = panel;
  const { isFollowPending } = useFollow();
  const isRequests = followTab === 'Requests';

  return (
    <div className="space-y-5">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Following List
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Manage the people you follow and shape what appears in your feed.
        </p>
      </div>

      <label className="flex h-[50px] items-center gap-3 rounded-[15px] border border-[#d0d5dd] px-4 dark:border-white/15 dark:bg-[#111827]">
        <Search className="h-4 w-4 text-[#475467] dark:text-slate-400" />
        <input
          type="text"
          value={followSearch}
          onChange={(e) => setFollowSearch(e.target.value)}
          placeholder="Search people you follow"
          className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[#737373]"
        />
        <FigmaIcon src={FIGMA_ICONS.filterList} mode="mask" className="h-4 w-4 text-[#475467]" />
      </label>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          {['Following', 'Followers', 'Requests'].map((tab) => {
            const active = followTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFollowTab(tab)}
                className={`relative pb-2 text-[14px] font-semibold cursor-pointer ${
                  active
                    ? 'text-[#5f03ff] dark:text-[#b794ff]'
                    : 'text-[#737373] hover:text-black dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab}
                {active && (
                  <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-[2px] w-7 rounded-full bg-[#5f03ff]" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setFollowSortMode('default');
            showSaved('Sorted by default order');
          }}
          className="h-[40px] rounded-full border border-[#d0d5dd] px-6 text-[13px] font-semibold text-black dark:border-white/20 dark:text-white cursor-pointer"
        >
          {followSortMode === 'default'
            ? 'Default order'
            : followSortMode === 'least'
              ? 'A → Z'
              : 'Z → A'}
        </button>
      </div>

      <div>
        <NavRow
          title="Least interacted with"
          subtitle="Review accounts you haven't connected with recently"
          onClick={() => {
            setFollowSortMode('least');
            showSaved('Sorted least interacted accounts');
          }}
        />
        <NavRow
          title="Most shown in feed"
          subtitle="See which accounts appear most often in your feed"
          onClick={() => {
            setFollowSortMode('most');
            showSaved('Sorted top accounts in feed');
          }}
        />
      </div>

      <h2 className="pt-2 text-[15px] font-bold text-black dark:text-white">
        All {followTab.toLowerCase()} · {filteredFollowing.length}
      </h2>

      <div className="divide-y divide-[#ececf1] dark:divide-white/10">
        {filteredFollowing.map((acc) => (
          <div key={acc.id} className="flex items-center justify-between gap-3 py-4">
            <button
              type="button"
              onClick={() => onOpenProfile?.(acc.id, acc.handle || acc.name)}
              className="flex min-w-0 items-center gap-3.5 text-left transition hover:opacity-80 cursor-pointer"
            >
              <img
                src={acc.avatar || defaultAvatar}
                alt={acc.name}
                className="h-12 w-12 shrink-0 rounded-full object-cover bg-[#f2eefd]"
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-[14.5px] font-bold text-black dark:text-white">
                  <span className="truncate">{acc.name}</span>
                  {acc.verified && <VerifiedBadge size={16} />}
                </p>
                <p className="truncate text-[12px] text-[#737373] dark:text-slate-400">
                  {[acc.handle, acc.bio].filter(Boolean).join(' · ')}
                </p>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenProfile?.(acc.id, acc.handle || acc.name)}
                className="hidden sm:inline-flex h-[40px] items-center rounded-full border border-[#d0d5dd] px-4 text-[12.5px] font-semibold text-black transition hover:bg-black/5 dark:border-white/20 dark:text-white dark:hover:bg-white/10 cursor-pointer"
              >
                View profile
              </button>
              <button
                type="button"
                onClick={() =>
                  isRequests ? void ctrl.cancelFollowRequest(acc.id) : toggleFollowAccount(acc.id)
                }
                disabled={isFollowPending(acc.id)}
                className={`h-[40px] rounded-full px-6 sm:px-8 text-[13px] font-semibold disabled:opacity-60 cursor-pointer ${
                  acc.following || isRequests
                    ? 'border border-[#d0d5dd] text-black dark:border-white/20 dark:text-white'
                    : 'bg-[#5f03ff] text-white'
                }`}
              >
                {isRequests ? 'Cancel request' : acc.following ? 'Following' : 'Follow'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="pt-2 text-[12px] text-[#737373] dark:text-slate-400">
        You can unfollow an account at any time. They won&apos;t be notified.
      </p>
    </div>
  );
}
