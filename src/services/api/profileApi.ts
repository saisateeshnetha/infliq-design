/**
 * @module services/api/profileApi.ts
 * Own profile, preferences, verification, highlights and account actions.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    updateProfileMe: builder.mutation<unknown, { name?: string; username?: string; email?: string; phone?: string; location?: string; bio?: string; avatar?: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.ME,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile', 'Auth'],
    }),
    getPreferences: builder.query<{ success?: boolean; preferences?: Record<string, unknown> }, void>({
      query: () => API_ENDPOINTS.USERS.PREFERENCES,
      providesTags: ['Profile'],
    }),
    updateLanguagePreference: builder.mutation<unknown, { appLanguage: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.PREFERENCES_LANGUAGE,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    updateAccessibilityPreferences: builder.mutation<unknown, Record<string, boolean | string>>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.PREFERENCES_ACCESSIBILITY,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    getVerificationStatus: builder.query<{ success?: boolean; isVerified?: boolean; checklist?: Record<string, boolean>; latestRequest?: unknown }, void>({
      query: () => API_ENDPOINTS.USERS.VERIFICATION_REQUEST,
      providesTags: ['Profile'],
    }),
    submitVerificationRequest: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.VERIFICATION_REQUEST,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    updateAccountType: builder.mutation<unknown, { accountType: 'personal' | 'creator' | 'business' }>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.ACCOUNT_TYPE,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    getDataExports: builder.query<{ success?: boolean; exports?: unknown[] }, void>({
      query: () => API_ENDPOINTS.USERS.DATA_EXPORT,
      providesTags: ['Profile'],
    }),
    requestDataExport: builder.mutation<unknown, void>({
      query: () => ({
        url: API_ENDPOINTS.USERS.DATA_EXPORT,
        method: 'POST',
      }),
      invalidatesTags: ['Profile'],
    }),
    deactivateAccount: builder.mutation<unknown, { reason?: string } | void>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.DEACTIVATE,
        method: 'POST',
        body: body || {},
      }),
      invalidatesTags: ['Profile', 'Auth'],
    }),
    deleteProfileAccount: builder.mutation<unknown, { reason?: string } | void>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.DELETE_REQUEST,
        method: 'POST',
        body: body || {},
      }),
      invalidatesTags: ['Profile', 'Auth'],
    }),
    cancelAccountDeletion: builder.mutation<unknown, void>({
      query: () => ({ url: API_ENDPOINTS.USERS.DELETE_REQUEST, method: 'DELETE' }),
      invalidatesTags: ['Profile', 'Auth'],
    }),
    getUserHighlights: builder.query<{ success?: boolean; highlights?: unknown[] }, string>({
      query: (id) => API_ENDPOINTS.USERS.HIGHLIGHTS(id),
      providesTags: ['Profile'],
    }),
    getTimeSpent: builder.query<
      { success?: boolean; totalSeconds?: number; avgDailySeconds?: number; daily?: Array<{ day: string; seconds: number }> },
      void
    >({
      query: () => API_ENDPOINTS.USERS.TIME_SPENT,
    }),
    logTimeSpent: builder.mutation<unknown, { seconds: number }>({
      query: (body) => ({ url: API_ENDPOINTS.USERS.TIME_SPENT, method: 'POST', body }),
    }),
    updateDataSaverPreference: builder.mutation<unknown, { dataSaver: boolean }>({
      query: (body) => ({ url: API_ENDPOINTS.USERS.PREFERENCES_DATA_SAVER, method: 'PATCH', body }),
      invalidatesTags: ['Profile'],
    }),
    updateVerificationVisibility: builder.mutation<unknown, { showVerifiedBadge: boolean }>({
      query: (body) => ({ url: API_ENDPOINTS.USERS.VERIFICATION_VISIBILITY, method: 'PATCH', body }),
      invalidatesTags: ['Auth', 'Profile'],
    }),
    createHighlight: builder.mutation<unknown, { title: string; storyIds: string[]; coverUrl?: string }>({
      query: (body) => ({ url: API_ENDPOINTS.POSTS.HIGHLIGHTS, method: 'POST', body }),
      invalidatesTags: ['Profile'],
    }),
    updateHighlight: builder.mutation<unknown, { id: string; title?: string; storyIds?: string[] }>({
      query: ({ id, ...body }) => ({ url: API_ENDPOINTS.POSTS.HIGHLIGHT_BY_ID(id), method: 'PATCH', body }),
      invalidatesTags: ['Profile'],
    }),
    deleteHighlight: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.POSTS.HIGHLIGHT_BY_ID(id), method: 'DELETE' }),
      invalidatesTags: ['Profile'],
    }),
  }),
});

export const {
  useUpdateProfileMeMutation,
  useGetPreferencesQuery,
  useUpdateLanguagePreferenceMutation,
  useUpdateAccessibilityPreferencesMutation,
  useGetVerificationStatusQuery,
  useSubmitVerificationRequestMutation,
  useUpdateAccountTypeMutation,
  useGetDataExportsQuery,
  useRequestDataExportMutation,
  useDeactivateAccountMutation,
  useDeleteProfileAccountMutation,
  useCancelAccountDeletionMutation,
  useGetUserHighlightsQuery,
  useGetTimeSpentQuery,
  useLogTimeSpentMutation,
  useUpdateDataSaverPreferenceMutation,
  useUpdateVerificationVisibilityMutation,
  useCreateHighlightMutation,
  useUpdateHighlightMutation,
  useDeleteHighlightMutation,
} = profileApi;
