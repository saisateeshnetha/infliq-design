/**
 * @module hooks/controllers/useCommunityController.ts
 * Controller hook managing Community state, live API hydration, and join/leave/bookmark actions.
 */
import { useCallback, useMemo } from 'react';
import { asList, pick, runAction, runOrUndo, toPerson } from '@/utils/apiShapes';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import {
  useBookmarkCommunityMutation,
  useCancelCommunityRequestMutation,
  useCreateCommunityMutation,
  useGetBookmarkedCommunitiesQuery,
  useGetCommunitiesQuery,
  useGetCommunityFiltersQuery,
  useGetMyCommunitiesQuery,
  useGlobalSearchQuery,
  useRequestCommunityJoinMutation,
  useSyncJoinCommunityMutation,
} from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setCommunitySearchTerm,
  setCommunityViewMode,
  setCountryFilter,
  toggleJoinDirectory,
  toggleJoinFeatured,
} from '@/store/slices/communitySlice';
import type { CommunityItem } from '@/types';

/** "IN" as "India"; anything that is not a country code is returned as it is. */
export function countryName(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return code;
  return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) || code;
}

export function mapApiCommunity(
  raw: Record<string, unknown>,
  joinedIds: Set<string>,
  bookmarkedSet: Set<string>
): CommunityItem {
  const id = String(raw.id || '');
  const count = raw.members_count ?? raw.membersCount;
  const more = Number(raw.moreMembersCount) || 0;
  const preview = asList(raw.memberPreview).map(toPerson);
  const rawMembers = Array.isArray(raw.members) ? raw.members : [];
  const members = preview.length ? preview.map((p) => p.avatar) : rawMembers
    .map((m) => {
      if (typeof m === 'string') return resolveMediaUrl(m, false);
      if (m && typeof m === 'object') {
        const obj = m as Record<string, unknown>;
        return resolveMediaUrl(String(obj.avatar || obj.url || ''), true);
      }
      return '';
    })
    .filter(Boolean);
  return {
    id,
    name: String(raw.name || 'Community'),
    country: countryName(pick(raw, 'countryCode', 'country_code', 'country', 'region')) || 'Global',
    members,
    memberPeople: preview.map((p) => ({ id: p.id, name: p.name })),
    extraCount: more > 0 ? `${more}+` : String(count ?? '0'),
    image: resolveMediaUrl(String(raw.coverUrl || raw.cover_url || raw.coverImage || raw.image || ''), false),
    iconSrc: resolveMediaUrl(String(raw.iconUrl || raw.icon_url || ''), false) || undefined,
    fullIcon: true,
    joined: Boolean(raw.isMember ?? raw.joined ?? joinedIds.has(id)),
    requested: raw.joinStatus === 'pending',
    bookmarked: Boolean(raw.isBookmarked ?? raw.bookmarked) || bookmarkedSet.has(id),
    description: String(raw.description || ''),
    category: String(raw.category || ''),
    membersCount: count === undefined ? undefined : Number(count),
    isPrivate: Boolean(raw.isPrivate ?? raw.is_private ?? raw.visibility === 'private'),
  };
}

export function useCommunityController() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { viewMode, featured, directory, bookmarkedIds, countryFilter, searchTerm } =
    useAppSelector((s) => s.community);

  const trimmedSearch = searchTerm.trim();
  const { data: communitiesData } = useGetCommunitiesQuery(undefined, { skip: !isAuthenticated });
  const { data: filtersData } = useGetCommunityFiltersQuery(undefined, { skip: !isAuthenticated });
  const { data: myCommunitiesData } = useGetMyCommunitiesQuery(undefined, { skip: !isAuthenticated });
  const { data: bookmarkedCommunitiesData } = useGetBookmarkedCommunitiesQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: searchData } = useGlobalSearchQuery(
    { q: trimmedSearch, type: 'communities' },
    { skip: !isAuthenticated || trimmedSearch.length < 2 }
  );

  const [syncJoin] = useSyncJoinCommunityMutation();
  const [requestJoin] = useRequestCommunityJoinMutation();
  const [cancelJoinRequest] = useCancelCommunityRequestMutation();
  const [bookmarkCommunity] = useBookmarkCommunityMutation();
  const [createCommunityMutation, { isLoading: isCreatingCommunity }] = useCreateCommunityMutation();

  const mergedDirectory = useMemo(() => {
    const myIds = new Set(
      (Array.isArray(myCommunitiesData?.communities) ? myCommunitiesData.communities : []).map(
        (c) => String((c as Record<string, unknown>).id || '')
      )
    );
    const bookmarkedSet = new Set([
      ...bookmarkedIds,
      ...(Array.isArray(bookmarkedCommunitiesData?.communities)
        ? bookmarkedCommunitiesData.communities.map((c) =>
            String((c as Record<string, unknown>).id || '')
          )
        : []),
    ]);
    const apiList = Array.isArray(communitiesData?.communities)
      ? (communitiesData.communities as Array<Record<string, unknown>>).map((c) =>
          mapApiCommunity(c, myIds, bookmarkedSet)
        )
      : [];
    const rawSearchCommunities = Array.isArray(searchData?.communities)
      ? searchData.communities
      : Array.isArray(searchData?.results?.communities)
        ? searchData.results.communities
        : [];
    const searchList = (rawSearchCommunities as Array<Record<string, unknown>>).map((c) =>
      mapApiCommunity(c, myIds, bookmarkedSet)
    );
    const seen = new Set(apiList.map((c) => c.id));
    const combined = [...apiList];
    for (const item of searchList) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return [
      ...combined,
      ...directory
        .filter((c) => !seen.has(c.id))
        .map((c) => ({ ...c, bookmarked: c.bookmarked || bookmarkedSet.has(c.id) })),
    ];
  }, [bookmarkedCommunitiesData, bookmarkedIds, communitiesData, directory, myCommunitiesData, searchData]);

  const mergedFeatured = useMemo(() => {
    const seen = new Set(featured.map((c) => c.id));
    return [...featured, ...mergedDirectory.filter((c) => !seen.has(c.id)).slice(0, 6)];
  }, [featured, mergedDirectory]);

  const filteredDirectory = useMemo(() => {
    return mergedDirectory.filter((c) => {
      const matchCountry = countryFilter === 'All Regions' || c.country === countryFilter;
      const matchSearch =
        !searchTerm.trim() || c.name.toLowerCase().includes(searchTerm.trim().toLowerCase());
      return matchCountry && matchSearch;
    });
  }, [countryFilter, mergedDirectory, searchTerm]);

  const regions = useMemo(
    () => [
      'All Regions',
      ...new Set([
        ...(filtersData?.countries ?? []).map((c) => countryName(c.code || '')).filter(Boolean),
        ...mergedDirectory.map((c) => c.country),
      ]),
    ],
    [filtersData, mergedDirectory]
  );

  /** Private communities are joined by request; pressing again while waiting takes the request back. */
  const toggleJoinRequest = useCallback(
    (target: CommunityItem) =>
      target.requested
        ? runAction(cancelJoinRequest({ communityId: target.id }), 'Join request cancelled', 'Could not cancel the request')
        : runAction(requestJoin({ communityId: target.id }), 'Join request sent', 'Could not send join request'),
    [cancelJoinRequest, requestJoin]
  );

  const handleJoinFeatured = useCallback(
    (id: string) => {
      const target = mergedFeatured.find((c) => c.id === id);
      if (target?.isPrivate && !target.joined) {
        void toggleJoinRequest(target);
        return;
      }
      dispatch(toggleJoinFeatured(id));
      void runOrUndo(
        syncJoin({ communityId: id, leave: Boolean(target?.joined) }),
        () => dispatch(toggleJoinFeatured(id)),
        target?.joined ? 'Could not leave this community' : 'Could not join this community'
      );
    },
    [dispatch, mergedFeatured, syncJoin, toggleJoinRequest]
  );

  const handleJoinDirectory = useCallback(
    (id: string) => {
      const target = mergedDirectory.find((c) => c.id === id);
      if (target?.isPrivate && !target.joined) {
        void toggleJoinRequest(target);
        return;
      }
      dispatch(toggleJoinDirectory(id));
      void runOrUndo(
        syncJoin({ communityId: id, leave: Boolean(target?.joined) }),
        () => dispatch(toggleJoinDirectory(id)),
        target?.joined ? 'Could not leave this community' : 'Could not join this community'
      );
    },
    [dispatch, mergedDirectory, syncJoin, toggleJoinRequest]
  );

  const handleBookmarkDirectory = useCallback(
    (id: string) => {
      const target = mergedDirectory.find((c) => c.id === id);
      // The bookmark list is read again after a save, so the heart always shows what the server has.
      void runAction(
        bookmarkCommunity({ communityId: id, remove: Boolean(target?.bookmarked) }),
        '',
        'Could not update this bookmark'
      );
    },
    [bookmarkCommunity, mergedDirectory]
  );

  return {
    viewMode,
    setViewMode: (next: 'home' | 'directory') => dispatch(setCommunityViewMode(next)),
    featured: mergedFeatured,
    directory: mergedDirectory,
    regions,
    filteredDirectory,
    countryFilter,
    setCountryFilter: (region: string) => dispatch(setCountryFilter(region)),
    searchTerm,
    setSearchTerm: (term: string) => dispatch(setCommunitySearchTerm(term)),
    toggleJoinFeatured: handleJoinFeatured,
    toggleJoinDirectory: handleJoinDirectory,
    toggleBookmarkDirectory: handleBookmarkDirectory,
    createCommunity: (payload: {
      name: string;
      category: string;
      description?: string;
      iconUrl?: string;
      coverUrl?: string;
    }) =>
      createCommunityMutation(payload),
    isCreatingCommunity,
  };
}
