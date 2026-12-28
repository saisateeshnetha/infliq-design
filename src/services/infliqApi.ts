/**
 * @module services/infliqApi.ts
 * RTK Query injected CRUD and action endpoints aligned with Infliq API v2.1.0.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../api/endpoints';
import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  OtpSendRequest,
  OtpVerifyRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from '../types';

export const infliqApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ================= AUTHENTICATION =================
    sendOtp: builder.mutation<{ success: boolean; message: string; expiresInSeconds?: number }, OtpSendRequest>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.OTP_SEND,
        method: 'POST',
        body,
      }),
    }),
    verifyOtp: builder.mutation<{ success: boolean; verified?: boolean; message?: string }, OtpVerifyRequest>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.OTP_VERIFY,
        method: 'POST',
        body,
      }),
    }),
    verifyFirebasePhone: builder.mutation<
      LoginResponse,
      { idToken: string; username?: string; name?: string }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.FIREBASE_VERIFY_PHONE,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth', 'Profile'],
    }),
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: API_ENDPOINTS.AUTH.LOGIN,
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth', 'Profile'],
    }),
    register: builder.mutation<LoginResponse & { registered?: boolean; message?: string }, RegisterRequest>({
      query: (payload) => ({
        url: API_ENDPOINTS.AUTH.REGISTER,
        method: 'POST',
        body: {
          name: payload.name || payload.username,
          username: payload.username,
          email: payload.email,
          phone: payload.phone || payload.mobile,
          password: payload.password,
          otp: payload.otp,
        },
      }),
    }),
    forgotPassword: builder.mutation<{ success: boolean; message: string }, { identifier?: string; channel?: 'email' | 'phone'; target?: string }>({
      query: (payload) => ({
        url: API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
        method: 'POST',
        body: payload,
      }),
    }),
    resetPassword: builder.mutation<{ success?: boolean; reset?: boolean; message: string }, ResetPasswordRequest>({
      query: (payload) => ({
        url: API_ENDPOINTS.AUTH.RESET_PASSWORD,
        method: 'POST',
        body: payload,
      }),
    }),
    changePassword: builder.mutation<
      { success: boolean; message?: string },
      { currentPassword: string; newPassword: string; confirmPassword: string }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
        method: 'POST',
        body,
      }),
    }),
    getMe: builder.query<{ success?: boolean; user?: AuthUser } | AuthUser, void>({
      query: () => API_ENDPOINTS.USERS.ME,
      providesTags: ['Auth', 'Profile'],
    }),
    getPublicUser: builder.query<{ success?: boolean; user?: AuthUser }, string>({
      query: (userId) => API_ENDPOINTS.USERS.BY_ID(userId),
      providesTags: ['Profile'],
    }),
    logout: builder.mutation<{ success?: boolean; loggedOut?: boolean }, { refreshToken?: string } | void>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.LOGOUT,
        method: 'POST',
        body: body?.refreshToken ? { refreshToken: body.refreshToken } : undefined,
      }),
    }),
    refreshToken: builder.mutation<{ accessToken: string; refreshToken?: string; expiresAt?: number }, { refreshToken: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.REFRESH,
        method: 'POST',
        body,
      }),
    }),

    // ================= FEED, POSTS & ENGAGEMENT =================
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
    updateFeedPost: builder.mutation<unknown, { postId: string; caption?: string; isArchived?: boolean }>({
      query: ({ postId, ...body }) => ({
        url: API_ENDPOINTS.POSTS.BY_ID(postId),
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Feed'],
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
      invalidatesTags: ['Feed'],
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
    syncFollowProfile: builder.mutation<unknown, { profileId: string; unfollow?: boolean }>({
      query: ({ profileId, unfollow }) => ({
        url: API_ENDPOINTS.SOCIAL.FOLLOW(profileId),
        method: unfollow ? 'DELETE' : 'POST',
      }),
      invalidatesTags: ['Feed', 'Profile'],
    }),

    // ================= EXPLORE =================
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

    // ================= VIDEOS (SHORTS & VISION) =================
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

    // ================= COMMUNITIES =================
    getCommunities: builder.query<{ success?: boolean; communities?: unknown[] }, void>({
      query: () => API_ENDPOINTS.COMMUNITY.LIST,
      providesTags: ['Community'],
    }),
    getMyCommunities: builder.query<{ success?: boolean; communities?: unknown[] }, void>({
      query: () => API_ENDPOINTS.COMMUNITY.MINE,
      providesTags: ['Community'],
    }),
    createCommunity: builder.mutation<unknown, { name: string; category: string; description?: string }>({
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

    // ================= CREATION =================
    publishStudioPost: builder.mutation<
      unknown,
      { postKind: string; caption: string; location?: string; mediaId?: string; mediaIds?: string[] }
    >({
      query: (body) => {
        const typeMap: Record<string, string> = {
          post: 'post',
          short: 'short',
          story: 'story',
          vision: 'vision',
          'ghost-note': 'ghost_note',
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
          },
        };
      },
      invalidatesTags: ['Feed', 'Videos'],
    }),

    // ================= NOTIFICATIONS & SOCIAL REQUESTS =================
    getNotifications: builder.query<
      { success?: boolean; unreadCount?: number; notifications?: unknown[] },
      { limit?: number; offset?: number; unreadOnly?: boolean } | void
    >({
      query: (params) => {
        const limit = params?.limit ?? 30;
        const offset = params?.offset ?? 0;
        const unreadOnly = params?.unreadOnly ?? false;
        return `${API_ENDPOINTS.NOTIFICATIONS.BASE}?limit=${limit}&offset=${offset}&unreadOnly=${unreadOnly}`;
      },
      providesTags: ['Notifications'],
    }),
    getNotificationsUnreadCount: builder.query<{ success?: boolean; unreadCount?: number }, void>({
      query: () => API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT,
      providesTags: ['Notifications'],
    }),
    markNotificationRead: builder.mutation<unknown, string>({
      query: (id) => ({
        url: API_ENDPOINTS.NOTIFICATIONS.READ(id),
        method: 'PATCH',
      }),
      invalidatesTags: ['Notifications'],
    }),
    markAllNotificationsRead: builder.mutation<unknown, void>({
      query: () => ({
        url: API_ENDPOINTS.NOTIFICATIONS.READ_ALL,
        method: 'PATCH',
      }),
      invalidatesTags: ['Notifications'],
    }),
    deleteNotification: builder.mutation<unknown, string>({
      query: (id) => ({
        url: API_ENDPOINTS.NOTIFICATIONS.BY_ID(id),
        method: 'DELETE',
      }),
      invalidatesTags: ['Notifications'],
    }),
    registerNotificationDevice: builder.mutation<
      unknown,
      { token: string; platform: 'web' | 'android' | 'ios'; deviceName?: string }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.NOTIFICATIONS.DEVICES,
        method: 'POST',
        body,
      }),
    }),
    unregisterNotificationDevice: builder.mutation<unknown, { token: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.NOTIFICATIONS.DEVICES,
        method: 'DELETE',
        body,
      }),
    }),
    sendTestPushNotification: builder.mutation<unknown, void>({
      query: () => ({
        url: API_ENDPOINTS.NOTIFICATIONS.TEST_PUSH,
        method: 'POST',
      }),
      invalidatesTags: ['Notifications'],
    }),
    getIncomingRequests: builder.query<{ success?: boolean; count?: number; requests?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.REQUESTS_INCOMING,
      providesTags: ['Notifications'],
    }),
    getEngagementActivity: builder.query<{ success?: boolean; activity?: Record<string, unknown[]> }, void>({
      query: () => API_ENDPOINTS.ENGAGEMENT.ACTIVITY,
      providesTags: ['Notifications', 'Profile'],
    }),
    respondNotification: builder.mutation<unknown, { notificationId: string; accept: boolean }>({
      query: ({ notificationId, accept }) => ({
        url: accept
          ? API_ENDPOINTS.SOCIAL.REQUEST_ACCEPT(notificationId)
          : API_ENDPOINTS.SOCIAL.REQUEST_REJECT(notificationId),
        method: 'POST',
      }),
      invalidatesTags: ['Notifications', 'Feed'],
    }),

    // ================= PROFILE & SETTINGS =================
    updateProfileMe: builder.mutation<unknown, { name?: string; username?: string; email?: string; phone?: string; location?: string; bio?: string; avatar?: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.ME,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile', 'Auth'],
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
    getSavedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ENGAGEMENT.SAVED,
      providesTags: ['Profile'],
    }),
    getArchivedPosts: builder.query<{ success?: boolean; posts?: unknown[] }, void>({
      query: () => API_ENDPOINTS.POSTS.ARCHIVED,
      providesTags: ['Profile'],
    }),
    getPreferences: builder.query<{ success?: boolean; preferences?: Record<string, unknown> }, void>({
      query: () => API_ENDPOINTS.USERS.PREFERENCES,
      providesTags: ['Profile'],
    }),
    updateNotificationPreferences: builder.mutation<unknown, Record<string, boolean>>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.PREFERENCES_NOTIFICATIONS,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    updateLanguagePreference: builder.mutation<unknown, { appLanguage: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.PREFERENCES_LANGUAGE,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    updateAccessibilityPreferences: builder.mutation<unknown, Record<string, boolean>>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.PREFERENCES_ACCESSIBILITY,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    getSecuritySettings: builder.query<{ success?: boolean; security?: Record<string, unknown>; sessions?: unknown[] }, void>({
      query: () => API_ENDPOINTS.USERS.SECURITY,
      providesTags: ['Profile'],
    }),
    updateSecuritySettings: builder.mutation<unknown, { twoFactorEnabled?: boolean; loginAlertsEnabled?: boolean }>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.SECURITY,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
    getAuthSessions: builder.query<{ success?: boolean; sessions?: unknown[] }, void>({
      query: () => API_ENDPOINTS.AUTH.SESSIONS,
      providesTags: ['Profile'],
    }),
    revokeSession: builder.mutation<unknown, string>({
      query: (sessionId) => ({
        url: API_ENDPOINTS.AUTH.SESSION_BY_ID(sessionId),
        method: 'DELETE',
      }),
      invalidatesTags: ['Profile'],
    }),
    revokeAllOtherSessions: builder.mutation<unknown, void>({
      query: () => ({
        url: API_ENDPOINTS.AUTH.SESSIONS,
        method: 'DELETE',
      }),
      invalidatesTags: ['Profile'],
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
    getPostLikes: builder.query<{ success?: boolean; likes?: unknown[] }, string>({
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
  }),
});

export const {
  useSendOtpMutation,
  useVerifyOtpMutation,
  useVerifyFirebasePhoneMutation,
  useLoginMutation,
  useRegisterMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useGetMeQuery,
  useGetPublicUserQuery,
  useLogoutMutation,
  useRefreshTokenMutation,
  useGetHomeFeedQuery,
  useGetVerifiedFeedQuery,
  useGetGlobalPulseFeedQuery,
  useGetGhostNotesFeedQuery,
  useGetStoriesQuery,
  useGetFeedPostsQuery,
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
  useSyncFollowProfileMutation,
  useGetExploreFeedQuery,
  useBookExploreEventMutation,
  useShareExplorePostMutation,
  useGetVideosShortsQuery,
  useSyncShortLikeMutation,
  useGetVisionVideosQuery,
  useSyncToggleSaveVideoMutation,
  useGetCommunitiesQuery,
  useGetMyCommunitiesQuery,
  useCreateCommunityMutation,
  useSyncJoinCommunityMutation,
  useGetCommunityMembersQuery,
  usePublishStudioPostMutation,
  useGetNotificationsQuery,
  useGetNotificationsUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useRegisterNotificationDeviceMutation,
  useUnregisterNotificationDeviceMutation,
  useSendTestPushNotificationMutation,
  useGetIncomingRequestsQuery,
  useGetEngagementActivityQuery,
  useRespondNotificationMutation,
  useUpdateProfileMeMutation,
  useGetSocialStatsQuery,
  useGetFollowersListQuery,
  useGetFollowingListQuery,
  useGetSavedPostsQuery,
  useGetArchivedPostsQuery,
  useGetPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  useUpdateLanguagePreferenceMutation,
  useUpdateAccessibilityPreferencesMutation,
  useGetSecuritySettingsQuery,
  useUpdateSecuritySettingsMutation,
  useGetAuthSessionsQuery,
  useRevokeSessionMutation,
  useRevokeAllOtherSessionsMutation,
  useGetPostLikesQuery,
  useGetPostMetricsMutation,
  useSubmitContentReportMutation,
  useGetOutgoingRequestsQuery,
  useSendFollowRequestMutation,
  useGetBlockedUsersQuery,
  useGetMutedUsersQuery,
  useBlockUserMutation,
  useMuteUserMutation,
  useGetSocialPrivacyQuery,
  useUpdateSocialPrivacyMutation,
  useGetVerificationStatusQuery,
  useSubmitVerificationRequestMutation,
  useUpdateAccountTypeMutation,
  useRequestDataExportMutation,
  useDeactivateAccountMutation,
  useDeleteProfileAccountMutation,
} = infliqApi;
