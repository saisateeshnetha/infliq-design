/**
 * @module pages/profile/PopularProfilesView.tsx
 * Full-page directory of popular creator profiles and live user search (/api/users/search).
 */
import { useState } from 'react';
import { ArrowLeft, Search, Users } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { asList, toPerson, runOrUndo } from '@/utils/apiShapes';
import {
  useGetFollowingListQuery,
  useGetUsersDirectoryQuery,
  useSearchUsersQuery,
  useSyncFollowProfileMutation,
} from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import { SMALL_BTN } from '@/components/common/ui';
import type { PopularProfile } from '@/types';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';

const DIRECTORY_PAGE = 24;

interface PopularProfilesViewProps {
  profiles: PopularProfile[];
  onBack: () => void;
  onToggleFollow: (profileId: string) => void;
  onOpenProfile: (userId: string, username?: string) => void;
}

export function PopularProfilesView({
  profiles,
  onBack,
  onToggleFollow,
  onOpenProfile,
}: PopularProfilesViewProps) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 280);

  const { data: searchData, isFetching: isSearching } = useSearchUsersQuery(debouncedQuery, {
    skip: debouncedQuery.length < 1,
  });

  const myId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [limit, setLimit] = useState(DIRECTORY_PAGE);
  const [followOverrides, setFollowOverrides] = useState<Record<string, boolean>>({});
  const [syncFollow] = useSyncFollowProfileMutation();
  const { data: followingData } = useGetFollowingListQuery(myId, { skip: !myId });
  const { data: directoryData, isFetching: directoryLoading } = useGetUsersDirectoryQuery({
    limit,
    excludeSelf: true,
  });
  const followingIds = new Set(asList(followingData?.following).map((f) => toPerson(f).id));
  const isFollowing = (id: string) =>
    followOverrides[id] ??
    (profiles.find((p) => p.id === id)?.following || followingIds.has(id));
  const toggleFollow = (id: string) => {
    if (profiles.some((p) => p.id === id)) {
      onToggleFollow(id);
      return;
    }
    const wasFollowing = isFollowing(id);
    setFollowOverrides((prev) => ({ ...prev, [id]: !wasFollowing }));
    void runOrUndo(
      syncFollow({ profileId: id, unfollow: wasFollowing }),
      () => setFollowOverrides((prev) => ({ ...prev, [id]: wasFollowing })),
      wasFollowing ? 'Could not unfollow this profile' : 'Could not follow this profile'
    );
  };

  const searchedProfiles: PopularProfile[] = Array.isArray(searchData?.users)
    ? searchData.users.map((u) => {
        const id = String(u.id || '');
        const existing = profiles.find((p) => p.id === id);
        return {
          id,
          name: String(u.name || u.username || 'Creator'),
          avatar: resolveMediaUrl(String(u.avatar || ''), true),
          verified: Boolean(u.isVerified ?? u.verified ?? false),
          followers: u.username ? `@${String(u.username)}` : existing?.followers || 'Creator',
          following: existing?.following ?? false,
        };
      })
    : [];

  const knownIds = new Set(profiles.map((p) => p.id));
  const directoryUsers = asList(directoryData?.users);
  const directoryProfiles: PopularProfile[] = directoryUsers
    .map(toPerson)
    .filter((p) => !knownIds.has(p.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      verified: p.verified,
      followers: p.username ? `@${p.username}` : 'Creator',
      following: false,
    }));
  const visibleProfiles = (
    debouncedQuery.length >= 1 ? searchedProfiles : [...profiles, ...directoryProfiles]
  ).map((p) => ({ ...p, following: isFollowing(p.id) }));
  const hasMore = !debouncedQuery && directoryUsers.length < Number(directoryData?.total ?? 0);

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-5 sm:px-6 xl:max-w-none xl:pt-7 xl:pr-9 xl:pl-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e5ea] bg-white text-black shadow-xs transition hover:bg-neutral-50 dark:border-white/15 dark:bg-[#111827] dark:text-white dark:hover:bg-[#1f2937] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-black dark:text-white">Popular Profiles</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Discover and follow creators on INFLIQ
            </p>
          </div>
        </div>

        <label className="flex h-10 w-full sm:w-72 items-center gap-2.5 rounded-xl border border-[#d0d5dd] bg-white px-3 shadow-xs dark:border-white/15 dark:bg-[#111827]">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creators or @username..."
            className="w-full bg-transparent text-sm text-black outline-none placeholder:text-slate-400 dark:text-white"
          />
        </label>
      </div>

      {isSearching ? (
        <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
          <p className="text-sm text-slate-500 dark:text-slate-400">Searching creators...</p>
        </div>
      ) : visibleProfiles.length === 0 ? (
        <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
          <Users className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold text-black dark:text-white">
            {debouncedQuery ? 'No matching profiles found' : 'No popular profiles yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {debouncedQuery
              ? 'Try searching with a different name or @username.'
              : 'Suggested creators will appear here as you explore the feed.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 2xl:grid-cols-3">
          {visibleProfiles.map((prof) => (
            <div
              key={prof.id}
              className="flex items-center justify-between gap-3 rounded-[20px] border border-[#e5e5ea] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition hover:shadow-md dark:border-white/10 dark:bg-[#111827]"
            >
              <button
                type="button"
                onClick={() => onOpenProfile(prof.id, prof.name)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer hover:opacity-85"
              >
                <img
                  src={prof.avatar || defaultAvatar}
                  alt={prof.name}
                  className="h-12 w-12 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-sm font-bold text-black dark:text-white">
                    <span className="truncate">{prof.name}</span>
                    {prof.verified && <VerifiedBadge size={14} />}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {prof.followers}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => toggleFollow(prof.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  prof.following
                    ? 'border border-black/15 bg-black/5 text-slate-800 dark:border-white/15 dark:bg-white/10 dark:text-slate-200'
                    : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
                }`}
              >
                {prof.following ? 'Following' : '+ Follow'}
              </button>
            </div>
          ))}
        </div>
      )}
      {hasMore && (
        <div className="mt-5 text-center">
          <button
            type="button"
            disabled={directoryLoading}
            onClick={() => setLimit((n) => n + DIRECTORY_PAGE)}
            className={SMALL_BTN}
          >
            {directoryLoading ? 'Loading…' : 'Show more'}
          </button>
        </div>
      )}
    </div>
  );
}
