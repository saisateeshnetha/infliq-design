/**
 * @module services/api/socialApi.ts
 * People: profiles, follows, requests, close friends, blocks and privacy.
 */
import type { AuthUser } from '@/types';
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const socialApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicUser: builder.query<{ success?: boolean; user?: AuthUser }, string>({
      query: (userId) => API_ENDPOINTS.USERS.BY_ID(userId),
      providesTags: ['Profile'],
    }),
    getUserByUsername: builder.query<{ success?: boolean; user?: AuthUser }, string>({
      query: (username) => API_ENDPOINTS.USERS.BY_USERNAME(username),
      providesTags: ['Profile'],
    }),
    searchUsers: builder.query<{ success?: boolean; users?: AuthUser[] }, string>({
      query: (q) => ({
        url: API_ENDPOINTS.USERS.SEARCH,
        params: { q },
      }),
      providesTags: ['Profile'],
    }),
    syncFollowProfile: builder.mutation<unknown, { profileId: string; unfollow?: boolean }>({
      query: ({ profileId, unfollow }) => ({
        url: API_ENDPOINTS.SOCIAL.FOLLOW(profileId),
        method: unfollow ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Feed', 'Profile'],
    }),
    getIncomingRequests: builder.query<{ success?: boolean; count?: number; requests?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.REQUESTS_INCOMING,
      providesTags: ['Notifications'],
    }),
    getSocialStats: builder.query<{ success?: boolean; followersCount?: number; followingCount?: number }, string>({
      query: (userId) => API_ENDPOINTS.SOCIAL.STATS(userId),
      providesTags: ['Profile'],
    }),
    getFollowersList: builder.query<{ success?: boolean; followers?: unknown[] }, string>({
      query: (userId) => API_ENDPOINTS.SOCIAL.FOLLOWERS(userId),
      providesTags: ['Profile'],
    }),
    getFollowingList: builder.query<{ success?: boolean; following?: unknown[] }, string>({
      query: (userId) => API_ENDPOINTS.SOCIAL.FOLLOWING(userId),
      providesTags: ['Profile'],
    }),
    getSocialPrivacy: builder.query<{ success?: boolean; privacy?: Record<string, unknown> }, void>({
      query: () => API_ENDPOINTS.SOCIAL.PRIVACY,
      providesTags: ['Profile'],
    }),
    updateSocialPrivacy: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({
        url: API_ENDPOINTS.SOCIAL.PRIVACY,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    getOutgoingRequests: builder.query<{ success?: boolean; requests?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.REQUESTS_OUTGOING,
      providesTags: ['Notifications', 'Profile'],
    }),
    sendFollowRequest: builder.mutation<unknown, string>({
      query: (targetUserId) => ({
        url: API_ENDPOINTS.SOCIAL.REQUEST_SEND(targetUserId),
        method: 'POST',
      }),
      invalidatesTags: ['Notifications', 'Profile'],
    }),
    cancelFollowRequest: builder.mutation<unknown, string>({
      query: (targetUserId) => ({
        url: API_ENDPOINTS.SOCIAL.REQUEST_SEND(targetUserId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Notifications', 'Profile'],
    }),
    getBlockedUsers: builder.query<{ success?: boolean; blocked?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.BLOCKED,
      providesTags: ['Profile'],
    }),
    getMutedUsers: builder.query<{ success?: boolean; muted?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.MUTED,
      providesTags: ['Profile'],
    }),
    blockUser: builder.mutation<unknown, { targetUserId: string; unblock?: boolean }>({
      query: ({ targetUserId, unblock }) => ({
        url: API_ENDPOINTS.SOCIAL.BLOCK(targetUserId),
        method: unblock ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Profile', 'Feed'],
    }),
    muteUser: builder.mutation<unknown, { targetUserId: string; unmute?: boolean }>({
      query: ({ targetUserId, unmute }) => ({
        url: API_ENDPOINTS.SOCIAL.MUTE(targetUserId),
        method: unmute ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Profile', 'Feed'],
    }),
    getUsersDirectory: builder.query<
      { success?: boolean; users?: AuthUser[]; total?: number },
      { limit?: number; offset?: number; q?: string; excludeSelf?: boolean } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.USERS.BASE, params: params || undefined }),
      providesTags: ['Profile'],
    }),
    getUserTaggedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, string>({
      query: (id) => API_ENDPOINTS.USERS.TAGGED_POSTS(id),
      providesTags: ['Feed', 'Profile'],
    }),
    getNewSocialRequests: builder.query<{ success?: boolean; count?: number; requests?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.REQUESTS_NEW,
      providesTags: ['Notifications'],
    }),
    getSocialSuggestions: builder.query<{ success?: boolean; users?: AuthUser[]; suggestions?: AuthUser[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.SUGGESTIONS,
      providesTags: ['Profile'],
    }),
    getCloseFriends: builder.query<{ success?: boolean; count?: number; closeFriends?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.CLOSE_FRIENDS,
      providesTags: ['Profile'],
    }),
    toggleCloseFriend: builder.mutation<unknown, { targetUserId: string; remove?: boolean }>({
      query: ({ targetUserId, remove }) => ({
        url: API_ENDPOINTS.SOCIAL.CLOSE_FRIEND(targetUserId),
        method: remove ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Profile'],
    }),
    getRestrictedUsers: builder.query<{ success?: boolean; count?: number; restricted?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.RESTRICTED,
      providesTags: ['Profile'],
    }),
    toggleRestrictUser: builder.mutation<unknown, { targetUserId: string; unrestrict?: boolean }>({
      query: ({ targetUserId, unrestrict }) => ({
        url: API_ENDPOINTS.SOCIAL.RESTRICT(targetUserId),
        method: unrestrict ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Profile', 'Feed'],
    }),
  }),
});

export const {
  useGetPublicUserQuery,
  useLazyGetPublicUserQuery,
  useGetUserByUsernameQuery,
  useLazyGetUserByUsernameQuery,
  useSearchUsersQuery,
  useLazySearchUsersQuery,
  useSyncFollowProfileMutation,
  useGetIncomingRequestsQuery,
  useGetSocialStatsQuery,
  useGetFollowersListQuery,
  useGetFollowingListQuery,
  useGetOutgoingRequestsQuery,
  useSendFollowRequestMutation,
  useCancelFollowRequestMutation,
  useGetBlockedUsersQuery,
  useGetMutedUsersQuery,
  useBlockUserMutation,
  useMuteUserMutation,
  useGetSocialPrivacyQuery,
  useUpdateSocialPrivacyMutation,
  useGetUsersDirectoryQuery,
  useGetUserTaggedPostsQuery,
  useGetNewSocialRequestsQuery,
  useGetSocialSuggestionsQuery,
  useGetCloseFriendsQuery,
  useToggleCloseFriendMutation,
  useGetRestrictedUsersQuery,
  useToggleRestrictUserMutation,
} = socialApi;
