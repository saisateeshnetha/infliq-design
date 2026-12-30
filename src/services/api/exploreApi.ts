/**
 * @module services/api/exploreApi.ts
 * Explore feed, search, events, hashtags and debates.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const exploreApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getExploreFeed: builder.query<{ success?: boolean; posts?: unknown[] }, { tab?: string; category?: string } | void>({
      query: (params) => ({
        url: API_ENDPOINTS.FEED.EXPLORE,
        params: params || undefined,
      }),
      providesTags: ['Explore'],
    }),
    bookExploreEvent: builder.mutation<unknown, { eventId: string }>({
      query: ({ eventId }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.SAVE(eventId),
        method: 'POST',
      }),
      invalidatesTags: ['Explore'],
    }),
    shareExplorePost: builder.mutation<unknown, { pinId: string; friendIds?: string[]; note?: string; channel?: string }>({
      query: ({ pinId, friendIds, note, channel }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.SHARE(pinId),
        method: 'POST',
        body: { channel: channel || 'in_app', recipientIds: friendIds, note },
      }),
      invalidatesTags: ['Feed', 'Explore'],
    }),
    globalSearch: builder.query<
      {
        success?: boolean;
        users?: unknown[];
        posts?: unknown[];
        communities?: unknown[];
        results?: { users?: unknown[]; posts?: unknown[]; communities?: unknown[] };
      },
      { q: string; type?: 'all' | 'users' | 'posts' | 'communities' }
    >({
      query: ({ q, type = 'all' }) => ({
        url: API_ENDPOINTS.SEARCH,
        params: { q, type },
      }),
      providesTags: ['Community', 'Feed', 'Profile'],
    }),
    getEvents: builder.query<
      { success?: boolean; events?: unknown[] },
      { city?: string; category?: string; q?: string; fromDate?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.EVENTS.BASE, params: params || undefined }),
      providesTags: ['Explore'],
    }),
    createEvent: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.EVENTS.BASE, method: 'POST', body }),
      invalidatesTags: ['Explore'],
    }),
    getEventById: builder.query<{ success?: boolean; event?: unknown }, string>({
      query: (id) => API_ENDPOINTS.EVENTS.BY_ID(id),
      providesTags: ['Explore'],
    }),
    bookEvent: builder.mutation<unknown, { id: string; cancel?: boolean }>({
      query: ({ id, cancel }) => ({
        url: API_ENDPOINTS.EVENTS.BOOK(id),
        method: cancel ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Explore'],
    }),
    getTrendingHashtags: builder.query<{ success?: boolean; hashtags?: unknown[] }, void>({
      query: () => API_ENDPOINTS.HASHTAGS.TRENDING,
      providesTags: ['Explore'],
    }),
    getHashtagPosts: builder.query<{ success?: boolean; posts?: unknown[] }, string>({
      query: (tag) => API_ENDPOINTS.HASHTAGS.POSTS(tag),
      providesTags: ['Explore', 'Feed'],
    }),
    followHashtag: builder.mutation<unknown, { tag: string; unfollow?: boolean }>({
      query: ({ tag, unfollow }) => ({
        url: API_ENDPOINTS.HASHTAGS.FOLLOW(tag),
        method: unfollow ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Explore'],
    }),
    getDebates: builder.query<{ success?: boolean; debates?: unknown[] }, void>({
      query: () => API_ENDPOINTS.DEBATES.BASE,
      providesTags: ['Feed'],
    }),
    createDebate: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.DEBATES.BASE, method: 'POST', body }),
      invalidatesTags: ['Feed'],
    }),
    getDebateById: builder.query<{ success?: boolean; debate?: unknown }, string>({
      query: (id) => API_ENDPOINTS.DEBATES.BY_ID(id),
      providesTags: ['Feed'],
    }),
    voteDebate: builder.mutation<unknown, { id: string; optionIndex: number }>({
      query: ({ id, optionIndex }) => ({
        url: API_ENDPOINTS.DEBATES.VOTE(id),
        method: 'POST',
        body: { optionIndex },
      }),
      invalidatesTags: ['Feed'],
    }),
    addDebateComment: builder.mutation<unknown, { id: string; body: string }>({
      query: ({ id, body }) => ({
        url: API_ENDPOINTS.DEBATES.COMMENTS(id),
        method: 'POST',
        body: { body },
      }),
      invalidatesTags: ['Feed'],
    }),
  }),
});

export const {
  useGetExploreFeedQuery,
  useBookExploreEventMutation,
  useShareExplorePostMutation,
  useGlobalSearchQuery,
  useLazyGlobalSearchQuery,
  useGetEventsQuery,
  useCreateEventMutation,
  useGetEventByIdQuery,
  useBookEventMutation,
  useGetTrendingHashtagsQuery,
  useGetHashtagPostsQuery,
  useFollowHashtagMutation,
  useGetDebatesQuery,
  useCreateDebateMutation,
  useGetDebateByIdQuery,
  useVoteDebateMutation,
  useAddDebateCommentMutation,
} = exploreApi;
