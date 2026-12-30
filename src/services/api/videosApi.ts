/**
 * @module services/api/videosApi.ts
 * Shorts and Vision long videos.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const videosApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVideosShorts: builder.query<{ success?: boolean; shorts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.FEED.SHORTS,
      providesTags: ['Videos'],
    }),
    syncShortLike: builder.mutation<unknown, { shortId: string; unlike?: boolean }>({
      query: ({ shortId, unlike }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.LIKE(shortId),
        method: unlike ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Videos'],
    }),
    getVisionVideos: builder.query<{ success?: boolean; videos?: unknown[] }, { category?: string } | void>({
      query: (params) => ({
        url: API_ENDPOINTS.FEED.VISION,
        params: params || undefined,
      }),
      providesTags: ['Videos'],
    }),
    syncToggleSaveVideo: builder.mutation<unknown, { videoId: string; unsave?: boolean }>({
      query: ({ videoId, unsave }) => ({
        url: API_ENDPOINTS.ENGAGEMENT.SAVE(videoId),
        method: unsave ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Feed', 'Videos', 'Profile'],
    }),
    publishVisionVideo: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.VISION.BASE, method: 'POST', body }),
      invalidatesTags: ['Videos'],
    }),
    getVisionLongVideos: builder.query<
      { success?: boolean; videos?: unknown[] },
      {
        category?: string;
        hashtag?: string;
        authorId?: string;
        q?: string;
        sort?: 'newest' | 'most_viewed';
        limit?: number;
        offset?: number;
      } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.VISION.BASE, params: params || undefined }),
      providesTags: ['Videos'],
    }),
    getVisionContinueWatching: builder.query<{ success?: boolean; videos?: unknown[] }, void>({
      query: () => API_ENDPOINTS.VISION.CONTINUE_WATCHING,
      providesTags: ['Videos'],
    }),
    getVisionVideoById: builder.query<{ success?: boolean; video?: Record<string, unknown> }, string>({
      query: (id) => API_ENDPOINTS.VISION.BY_ID(id),
      providesTags: ['Videos'],
    }),
    saveVisionProgress: builder.mutation<
      unknown,
      { id: string; watchedSeconds: number; durationSeconds?: number }
    >({
      query: ({ id, ...body }) => ({
        url: API_ENDPOINTS.VISION.PROGRESS(id),
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetVideosShortsQuery,
  useSyncShortLikeMutation,
  useGetVisionVideosQuery,
  useSyncToggleSaveVideoMutation,
  usePublishVisionVideoMutation,
  useGetVisionLongVideosQuery,
  useGetVisionContinueWatchingQuery,
  useGetVisionVideoByIdQuery,
  useSaveVisionProgressMutation,
} = videosApi;
