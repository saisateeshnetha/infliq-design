/**
 * @module services/api/creationApi.ts
 * Publishing, drafts, scheduled posts, audio and large uploads.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const creationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    publishStudioPost: builder.mutation<
      unknown,
      {
        postKind: string;
        caption: string;
        location?: string;
        mediaId?: string;
        mediaIds?: string[];
        taggedUserIds?: string[];
        audioTrack?: { id: string; startSeconds?: number; endSeconds?: number };
      }
    >({
      query: (body) => {
        const typeMap: Record<string, string> = {
          post: 'post',
          short: 'short',
          story: 'story',
          vision: 'vision',
          hashtag: 'ghost_note',
          'verified-voice': 'verified_voice',
        };
        return {
          url: API_ENDPOINTS.POSTS.BASE,
          method: 'POST',
          body: {
            type: typeMap[body.postKind] || 'post',
            caption: body.caption,
            location: body.location || '',
            visibility: 'public',
            mediaIds: body.mediaIds ?? (body.mediaId ? [body.mediaId] : []),
            ...(body.taggedUserIds?.length && { taggedUserIds: body.taggedUserIds }),
            ...(body.audioTrack && { audioTrack: body.audioTrack }),
          },
        };
      },
      invalidatesTags: ['Feed', 'Videos'],
    }),
    getDrafts: builder.query<{ success?: boolean; drafts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.POSTS.DRAFTS,
      providesTags: ['Feed'],
    }),
    createDraft: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.POSTS.DRAFTS, method: 'POST', body }),
      invalidatesTags: ['Feed'],
    }),
    updateDraft: builder.mutation<unknown, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({ url: API_ENDPOINTS.POSTS.DRAFT_BY_ID(id), method: 'PATCH', body }),
      invalidatesTags: ['Feed'],
    }),
    deleteDraft: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.POSTS.DRAFT_BY_ID(id), method: 'DELETE' }),
      invalidatesTags: ['Feed'],
    }),
    getScheduledPosts: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.POSTS.SCHEDULED,
      providesTags: ['Feed'],
    }),
    createScheduledPost: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.POSTS.SCHEDULED, method: 'POST', body }),
      invalidatesTags: ['Feed'],
    }),
    deleteScheduledPost: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.POSTS.SCHEDULED_BY_ID(id), method: 'DELETE' }),
      invalidatesTags: ['Feed'],
    }),
    getAudioTracks: builder.query<{ success?: boolean; tracks?: unknown[] }, { q?: string } | void>({
      query: (params) => ({ url: API_ENDPOINTS.MEDIA.AUDIO_TRACKS, params: params || undefined }),
    }),
    getTrendingAudioTracks: builder.query<{ success?: boolean; tracks?: unknown[] }, void>({
      query: () => API_ENDPOINTS.MEDIA.AUDIO_TRACKS_TRENDING,
    }),
    initMultipartUpload: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.MEDIA.MULTIPART_INIT, method: 'POST', body }),
    }),
    getMultipartPartUrl: builder.mutation<
      unknown,
      { mediaId: string; partNumber: number }
    >({
      query: ({ mediaId, partNumber }) => ({
        url: API_ENDPOINTS.MEDIA.MULTIPART_PART_URL(mediaId),
        method: 'POST',
        body: { partNumber },
      }),
    }),
    completeMultipartUpload: builder.mutation<
      unknown,
      { mediaId: string; parts: Array<{ partNumber: number; eTag: string }> }
    >({
      query: ({ mediaId, parts }) => ({
        url: API_ENDPOINTS.MEDIA.MULTIPART_COMPLETE(mediaId),
        method: 'POST',
        body: { parts },
      }),
    }),
    abortMultipartUpload: builder.mutation<unknown, string>({
      query: (mediaId) => ({ url: API_ENDPOINTS.MEDIA.MULTIPART_ABORT(mediaId), method: 'POST' }),
    }),
  }),
});

export const {
  usePublishStudioPostMutation,
  useGetDraftsQuery,
  useCreateDraftMutation,
  useUpdateDraftMutation,
  useDeleteDraftMutation,
  useGetScheduledPostsQuery,
  useCreateScheduledPostMutation,
  useDeleteScheduledPostMutation,
  useGetAudioTracksQuery,
  useGetTrendingAudioTracksQuery,
  useInitMultipartUploadMutation,
  useGetMultipartPartUrlMutation,
  useCompleteMultipartUploadMutation,
  useAbortMultipartUploadMutation,
} = creationApi;
