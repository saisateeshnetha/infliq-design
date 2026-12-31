/**
 * @module services/api/feedApi.ts
 * Posts, stories, comments, reactions, reposts and post insights.
 */
import toast from 'react-hot-toast';
import type { EngagementControls } from '@/types';
import { isCommentsDisabledError } from '@/utils/apiShapes';
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const feedApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHomeFeed: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.FEED.HOME,
      providesTags: ['Feed'],
    }),
    getVerifiedFeed: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.FEED.VERIFIED,
      providesTags: ['Feed'],
    }),
    getGlobalPulseFeed: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.FEED.GLOBAL_PULSE,
      providesTags: ['Feed'],
    }),
    getGhostNotesFeed: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.FEED.GHOST_NOTES,
      providesTags: ['Feed'],
    }),
    getStories: builder.query<{ success?: boolean; stories?: unknown[] }, void>({
      query: () => API_ENDPOINTS.POSTS.STORIES,
      providesTags: ['Feed'],
    }),
    getArchivedStories: builder.query<{ success?: boolean; stories?: unknown[] }, void>({
      query: () => API_ENDPOINTS.POSTS.STORIES_ARCHIVE,
      providesTags: ['Feed'],
    }),
    searchPosts: builder.query<{ success?: boolean; posts?: unknown[] }, string>({
      query: (q) => ({
        url: API_ENDPOINTS.POSTS.SEARCH,
        params: { q },
      }),
      providesTags: ['Feed'],
    }),
    getPostById: builder.query<{ success?: boolean; post?: Record<string, unknown> }, string>({
      query: (id) => API_ENDPOINTS.POSTS.BY_ID(encodeURIComponent(id)),
      providesTags: ['Feed'],
    }),
    getFeedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, { type?: string; communityId?: string; authorId?: string } | void>({
      query: (params) => ({
        url: API_ENDPOINTS.POSTS.BASE,
        params: params || undefined,
      }),
      providesTags: ['Feed'],
    }),
    createFeedPost: builder.mutation<unknown, { type?: string; caption: string; visibility?: string; mediaIds?: string[]; communityId?: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.POSTS.BASE,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Feed'],
    }),
    updateFeedPost: builder.mutation<
      unknown,
      { postId: string; caption?: string; isArchived?: boolean } & EngagementControls
    >({
      query: ({ postId, ...body }) => ({
        url: API_ENDPOINTS.POSTS.BY_ID(postId),
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Feed', 'Videos'],
    }),
    deleteFeedPost: builder.mutation<unknown, { postId: string }>({
      query: ({ postId }) => ({
        url: API_ENDPOINTS.POSTS.BY_ID(postId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Feed'],
    }),
    incrementPostView: builder.mutation<unknown, { postId: string }>({
      query: ({ postId }) => ({
        url: API_ENDPOINTS.POSTS.VIEW(postId),
        method: 'POST',
      }),
    }),
    getPostViewers: builder.query<
      {
        success?: boolean;
        postId?: string;
        viewsCount?: number;
        viewersCount?: number;
        viewers?: Array<{
          id: string;
          username?: string;
          name?: string;
          avatar?: string;
          isVerified?: boolean;
          viewedAt?: string;
        }>;
      },
      { postId: string; limit?: number; offset?: number }
    >({
      query: ({ postId, limit = 50, offset = 0 }) => ({
        url: API_ENDPOINTS.POSTS.VIEWERS(postId),
        params: { limit, offset },
      }),
      providesTags: ['Feed'],
    }),
    syncFeedLike: builder.mutation<unknown, { postId: string; unlike?: boolean }>({
      query: ({ postId, unlike }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.LIKE(postId),
        method: unlike ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Feed'],
    }),
    syncFeedComment: builder.mutation<unknown, { postId: string; text: string; parentId?: string }>({
      query: ({ postId, text, parentId }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.COMMENTS(postId),
        method: 'POST',
        body: { body: text, parentId },
      }),
      invalidatesTags: (_result, error) => (isCommentsDisabledError(error) ? ['Feed', 'Videos'] : ['Feed']),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch (failure) {
          const { error } = failure as { error?: unknown };
          if (isCommentsDisabledError(error)) toast.error('Comments are turned off for this post');
        }
      },
    }),
    getPostComments: builder.query<
      { success?: boolean; comments?: unknown[] },
      { postId: string; sort?: 'top' | 'newest'; parentId?: string }
    >({
      query: ({ postId, sort, parentId }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.COMMENTS(postId),
        params: {
          ...(sort ? { sort } : {}),
          ...(parentId ? { parentId } : {}),
        },
      }),
      providesTags: ['Feed'],
    }),
    syncCommentLike: builder.mutation<unknown, { commentId: string; unlike?: boolean }>({
      query: ({ commentId, unlike }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.COMMENT_LIKE(commentId),
        method: unlike ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Feed'],
    }),
    deleteComment: builder.mutation<unknown, { commentId: string }>({
      query: ({ commentId }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.COMMENT_DELETE(commentId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Feed'],
    }),
    getStoryComments: builder.query<
      { success?: boolean; totalComments?: number; comments?: unknown[] },
      string
    >({
      query: (storyId) => API_ENDPOINTS.ENGAGEMENT.STORY_COMMENTS(storyId),
      providesTags: ['Feed'],
    }),
    addStoryComment: builder.mutation<
      unknown,
      { storyId: string; body: string; parentId?: string }
    >({
      query: ({ storyId, body, parentId }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.STORY_COMMENTS(storyId),
        method: 'POST',
        body: { body, parentId },
      }),
      invalidatesTags: ['Feed'],
    }),
    deleteStoryComment: builder.mutation<unknown, { storyId: string; commentId: string }>({
      query: ({ storyId, commentId }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.STORY_COMMENT_DELETE(storyId, commentId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Feed'],
    }),
    getSavedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ENGAGEMENT.SAVED,
      providesTags: ['Profile'],
    }),
    getArchivedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.POSTS.ARCHIVED,
      providesTags: ['Profile'],
    }),
    getPostLikes: builder.query<{ success?: boolean; likes?: unknown[]; users?: unknown[] }, string>({
      query: (postId) => API_ENDPOINTS.ENGAGEMENT.LIKES(postId),
      providesTags: ['Feed'],
    }),
    getPostMetrics: builder.mutation<{ success?: boolean; metrics?: Record<string, unknown> }, { postIds: string[] }>({
      query: (body) => ({
        url: API_ENDPOINTS.ENGAGEMENT.METRICS,
        method: 'POST',
        body,
      }),
    }),
    submitContentReport: builder.mutation<unknown, { targetType: string; targetId?: string; reason: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.ENGAGEMENT.REPORTS,
        method: 'POST',
        body,
      }),
    }),
    syncPostReact: builder.mutation<
      unknown,
      { postId: string; reaction?: 'like' | 'love' | 'fire' | 'laugh' | 'clap' | 'wow'; remove?: boolean }
    >({
      query: ({ postId, reaction = 'like', remove }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.REACT(postId),
        method: remove ? 'DELETE' : 'POST',
        body: remove ? undefined : { reaction },
      }),
      invalidatesTags: ['Feed', 'Videos'],
    }),
    getAnalyticsOverview: builder.query<{ success?: boolean; analytics?: Record<string, unknown> }, void>({
      query: () => API_ENDPOINTS.ANALYTICS.OVERVIEW,
    }),
    getPostAnalytics: builder.query<unknown, string>({
      query: (postId) => API_ENDPOINTS.ANALYTICS.POST_BY_ID(postId),
    }),
    getLikedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ENGAGEMENT.LIKED,
      providesTags: ['Feed', 'Profile'],
    }),
    syncRepost: builder.mutation<unknown, { postId: string; undo?: boolean }>({
      query: ({ postId, undo }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.REPOST(postId),
        method: undo ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Feed', 'Videos'],
    }),
  }),
});

export const {
  useGetHomeFeedQuery,
  useGetVerifiedFeedQuery,
  useGetGlobalPulseFeedQuery,
  useGetGhostNotesFeedQuery,
  useGetStoriesQuery,
  useGetArchivedStoriesQuery,
  useSearchPostsQuery,
  useLazySearchPostsQuery,
  useGetFeedPostsQuery,
  useGetPostByIdQuery,
  useLazyGetPostByIdQuery,
  useCreateFeedPostMutation,
  useUpdateFeedPostMutation,
  useDeleteFeedPostMutation,
  useIncrementPostViewMutation,
  useGetPostViewersQuery,
  useSyncFeedLikeMutation,
  useSyncFeedCommentMutation,
  useGetPostCommentsQuery,
  useLazyGetPostCommentsQuery,
  useSyncCommentLikeMutation,
  useDeleteCommentMutation,
  useGetStoryCommentsQuery,
  useAddStoryCommentMutation,
  useDeleteStoryCommentMutation,
  useGetSavedPostsQuery,
  useGetArchivedPostsQuery,
  useGetPostLikesQuery,
  useGetPostMetricsMutation,
  useSubmitContentReportMutation,
  useSyncPostReactMutation,
  useGetAnalyticsOverviewQuery,
  useGetPostAnalyticsQuery,
  useGetLikedPostsQuery,
  useSyncRepostMutation,
} = feedApi;
