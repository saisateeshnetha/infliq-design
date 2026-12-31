/**
 * @module services/api/communityApi.ts
 * Communities, members and join requests.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const communityApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCommunities: builder.query<{ success?: boolean; communities?: unknown[] }, void>({
      query: () => ({ url: API_ENDPOINTS.COMMUNITY.LIST, params: { limit: 100 } }),
      providesTags: ['Community'],
    }),
    getCommunityFilters: builder.query<{ countries?: Array<{ code?: string; count?: number }> }, void>({
      query: () => API_ENDPOINTS.COMMUNITY.FILTERS,
      providesTags: ['Community'],
    }),
    getMyCommunities: builder.query<{ success?: boolean; communities?: unknown[] }, void>({
      query: () => API_ENDPOINTS.COMMUNITY.MINE,
      providesTags: ['Community'],
    }),
    createCommunity: builder.mutation<
      unknown,
      { name: string; category: string; description?: string; iconUrl?: string; coverUrl?: string }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.COMMUNITY.LIST,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Community'],
    }),
    syncJoinCommunity: builder.mutation<unknown, { communityId: string; leave?: boolean }>({
      query: ({ communityId, leave }) => ({
        url: leave ? API_ENDPOINTS.COMMUNITY.LEAVE(communityId) : API_ENDPOINTS.COMMUNITY.JOIN(communityId),
        method: leave ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Community'],
    }),
    getCommunityMembers: builder.query<{ success?: boolean; members?: unknown[] }, string>({
      query: (communityId) => API_ENDPOINTS.COMMUNITY.MEMBERS(communityId),
      providesTags: ['Community'],
    }),
    getBookmarkedCommunities: builder.query<{ success?: boolean; communities?: unknown[] }, void>({
      query: () => API_ENDPOINTS.COMMUNITY.BOOKMARKED,
      providesTags: ['Community'],
    }),
    bookmarkCommunity: builder.mutation<unknown, { communityId: string; remove?: boolean }>({
      query: ({ communityId, remove }) => ({
        url: API_ENDPOINTS.COMMUNITY.BOOKMARK(communityId),
        method: remove ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Community'],
    }),
    requestCommunityJoin: builder.mutation<unknown, { communityId: string }>({
      query: ({ communityId }) => ({
        url: API_ENDPOINTS.COMMUNITY.REQUESTS(communityId),
        method: 'POST',
      }),
      invalidatesTags: ['Community'],
    }),
    getCommunityRequests: builder.query<{ success?: boolean; requests?: unknown[] }, string>({
      query: (communityId) => API_ENDPOINTS.COMMUNITY.REQUESTS(communityId),
      providesTags: ['Community'],
    }),
    approveCommunityRequest: builder.mutation<unknown, { communityId: string; reqId: string }>({
      query: ({ communityId, reqId }) => ({
        url: API_ENDPOINTS.COMMUNITY.REQUEST_APPROVE(communityId, reqId),
        method: 'POST',
      }),
      invalidatesTags: ['Community'],
    }),
    rejectCommunityRequest: builder.mutation<unknown, { communityId: string; reqId: string }>({
      query: ({ communityId, reqId }) => ({
        url: API_ENDPOINTS.COMMUNITY.REQUEST_REJECT(communityId, reqId),
        method: 'POST',
      }),
      invalidatesTags: ['Community'],
    }),
    cancelCommunityRequest: builder.mutation<unknown, { communityId: string }>({
      query: ({ communityId }) => ({
        url: API_ENDPOINTS.COMMUNITY.REQUEST_MINE(communityId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Community'],
    }),
    updateCommunityMemberRole: builder.mutation<
      unknown,
      { communityId: string; userId: string; role: string }
    >({
      query: ({ communityId, userId, role }) => ({
        url: API_ENDPOINTS.COMMUNITY.MEMBER_ROLE(communityId, userId),
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: ['Community'],
    }),
    removeCommunityMember: builder.mutation<unknown, { communityId: string; userId: string }>({
      query: ({ communityId, userId }) => ({
        url: API_ENDPOINTS.COMMUNITY.MEMBER_REMOVE(communityId, userId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Community'],
    }),
  }),
});

export const {
  useGetCommunitiesQuery,
  useGetMyCommunitiesQuery,
  useCreateCommunityMutation,
  useSyncJoinCommunityMutation,
  useGetCommunityMembersQuery,
  useGetBookmarkedCommunitiesQuery,
  useBookmarkCommunityMutation,
  useRequestCommunityJoinMutation,
  useGetCommunityRequestsQuery,
  useApproveCommunityRequestMutation,
  useRejectCommunityRequestMutation,
  useCancelCommunityRequestMutation,
  useGetCommunityFiltersQuery,
  useUpdateCommunityMemberRoleMutation,
  useRemoveCommunityMemberMutation,
} = communityApi;
