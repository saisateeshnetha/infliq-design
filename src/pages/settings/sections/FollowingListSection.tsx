/**
 * @module pages/settings/sections/FollowingListSection.tsx
 * Following, followers and sent requests.
 */
import { useState } from 'react';
import { useGetMutedUsersQuery } from '@/services/api';
import { asList } from '@/utils/apiShapes';
import { LimitedAccountsPanel } from '@/pages/settings/components/SocialListsPanel';
import { useFollow } from '@/hooks/useFollow';
import { Search } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import {
  GROUP_TITLE,
  NavRow,
  PhoneFooter,
  ROW,
  RowChevron,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
  SECONDARY_BUTTON,
  SettingsHead,
} from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const SORT_NAMES = { default: 'Default', least: 'A → Z', most: 'Z → A' } as const;
const NEXT_SORT = { default: 'least', least: 'most', most: 'default' } as const;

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
  const [mutedOpen, setMutedOpen] = useState(false);
  const muted = asList(useGetMutedUsersQuery().data?.muted).length;
  const isRequests = followTab === 'Requests';

  return (
    <div className="[--nav-top:8px] [--nav-bottom:12px]">
      <SettingsHead
        title="Following List"
        text="Manage the people you follow and shape what appears in your feed."
        phoneTitle={`${followTab} · ${filteredFollowing.length}`}
        phoneText="The people and creators who make your feed yours."
      />

      <label className={`mt-5 md:mt-[31px] ${SEARCH_BOX}`}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={followSearch}
          onChange={(e) => setFollowSearch(e.target.value)}
          placeholder="Search people you follow"
          className={SEARCH_INPUT}
        />
        <FigmaIcon src={FIGMA_ICONS.filterList} mode="mask" className="h-6 w-6 shrink-0 text-[#200e32] max-md:hidden dark:text-slate-300" />
      </label>

      <div className="mt-[33px] mb-[22px] flex flex-wrap items-start justify-between gap-4 max-md:hidden">
        <div className="flex gap-3.5 xl:gap-[34px]">
          {['Following', 'Followers', 'Requests'].map((tab) => {
            const active = followTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFollowTab(tab)}
                className={`relative min-w-[100px] pt-1.5 pb-2.5 text-[16px] leading-6 font-bold cursor-pointer ${
                  active
                    ? 'text-[#5f03ff] dark:text-[#b794ff]'
                    : 'text-[#595959] hover:text-black dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab}
                {active && (
                  <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-[2px] w-8 rounded-full bg-[#5f03ff]" />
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
          className={SECONDARY_BUTTON}
        >
          {followSortMode === 'default' ? 'Default order' : SORT_NAMES[followSortMode]}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setFollowSortMode(NEXT_SORT[followSortMode])}
        className={`mt-5 ${ROW} text-[14px] text-black md:hidden dark:text-white cursor-pointer`}
      >
        <span className="flex-1">Sort by</span>
        <span className="text-[12px] font-medium text-[#595959] -mr-2 dark:text-slate-400">{SORT_NAMES[followSortMode]}</span>
        <RowChevron />
      </button>
      <div className="max-md:hidden">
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

      <h2 className={`mt-9 mb-3 max-md:hidden ${GROUP_TITLE}`}>
        All {followTab.toLowerCase()} · {filteredFollowing.length}
      </h2>

      <div className="max-md:mt-5 max-md:mb-5 max-md:border-y max-md:border-dashed max-md:border-[#d9d9d9] max-md:py-5 max-md:dark:border-white/15">
        {filteredFollowing.map((acc) => (
          <div key={acc.id} className="flex items-center justify-between gap-3 max-md:min-h-[70px] max-md:py-2 md:h-[100px] md:border-b md:border-[#d9d9d9] dark:border-white/15">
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
                <p className="flex items-center gap-1.5 truncate text-[14px] leading-6 font-bold text-black md:text-[18px] dark:text-white">
                  <span className="truncate">{acc.name}</span>
                  {acc.verified && <VerifiedBadge size={16} />}
                </p>
                <p className="truncate text-[12px] leading-4 font-medium text-[#595959] md:text-[14px] md:leading-6 md:font-normal dark:text-slate-400">
                  {[acc.handle, acc.bio].filter(Boolean).join(' · ')}
                </p>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  isRequests ? void ctrl.cancelFollowRequest(acc.id) : toggleFollowAccount(acc.id)
                }
                disabled={isFollowPending(acc.id)}
                className={`h-9 min-w-[90px] rounded-[30px] px-2.5 text-[16px] font-medium md:h-[55px] md:min-w-[208px] disabled:opacity-60 cursor-pointer ${
                  acc.following || isRequests
                    ? 'border border-[#d9d9d9] text-black max-md:border-0 max-md:bg-[#f2eefd] max-md:text-[#5f03ff] dark:border-white/20 dark:text-white max-md:dark:bg-[#5f03ff]/20 max-md:dark:text-[#b794ff]'
                    : 'bg-[#5f03ff] text-white'
                }`}
              >
                {isRequests ? 'Cancel request' : acc.following ? 'Following' : 'Follow'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="md:hidden">
        <NavRow
          title="Muted accounts"
          subtitle="Manage accounts you've muted"
          value={muted}
          expanded={mutedOpen}
          onClick={() => setMutedOpen((o) => !o)}
        />
        {mutedOpen && <LimitedAccountsPanel only="Muted" onOpenProfile={onOpenProfile} />}
        <PhoneFooter>Only you can see how you sort your following list.</PhoneFooter>
      </div>
      <p className="mt-[51px] text-[14px] leading-6 text-[#595959] max-md:hidden dark:text-slate-400">
        You can unfollow an account at any time. They won&apos;t be notified.
      </p>
    </div>
  );
}
