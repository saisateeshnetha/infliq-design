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
    verifyLogin2fa: builder.mutation<LoginResponse, { challengeToken: string; code: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.LOGIN_2FA_VERIFY,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth', 'Profile'],
    }),
    selectLoginAccount: builder.mutation<
      LoginResponse,
      { selectionToken: string; userId: string }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.LOGIN_SELECT_ACCOUNT,
        method: 'POST',
        body,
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
    checkUsername: builder.query<
      {
        success?: boolean;
        username?: string;
        valid?: boolean;
        available?: boolean;
        reason?: string;
        suggestions?: string[];
        message?: string;
        error?: string;
      },
      string
    >({
      query: (username) => ({
        url: API_ENDPOINTS.AUTH.CHECK_USERNAME,
        params: { username },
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

    // ================= HEALTH, REACTIONS, PAYMENTS & ADMIN =================
    getHealth: builder.query<{ status?: string; ok?: boolean }, void>({
      query: () => API_ENDPOINTS.HEALTH,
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
    createPaymentOrder: builder.mutation<
      { success?: boolean; accessKey?: string; paymentUrl?: string; order?: unknown },
      { amount: number; currency?: string; purpose?: string; metadata?: Record<string, unknown> }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.PAYMENTS.ORDERS,
        method: 'POST',
        body,
      }),
    }),
    getPaymentOrders: builder.query<{ success?: boolean; orders?: unknown[] }, void>({
      query: () => API_ENDPOINTS.PAYMENTS.ORDERS,
    }),
    getPaymentOrderById: builder.query<{ success?: boolean; order?: unknown }, string>({
      query: (id) => API_ENDPOINTS.PAYMENTS.ORDER_BY_ID(id),
    }),
    verifyPaymentOrder: builder.mutation<unknown, { id: string; payload?: Record<string, unknown> }>({
      query: ({ id, payload }) => ({
        url: API_ENDPOINTS.PAYMENTS.ORDER_VERIFY(id),
        method: 'POST',
        body: payload,
      }),
    }),
    refundPaymentOrder: builder.mutation<unknown, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: API_ENDPOINTS.PAYMENTS.ORDER_REFUND(id),
        method: 'POST',
        body: reason ? { reason } : undefined,
      }),
    }),
    adminBootstrap: builder.mutation<unknown, { email: string; password: string; name?: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.ADMIN.BOOTSTRAP,
        method: 'POST',
        body,
      }),
    }),
    adminLogin: builder.mutation<unknown, { email: string; password: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.ADMIN.LOGIN,
        method: 'POST',
        body,
      }),
    }),
    getAdminDashboard: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.DASHBOARD,
    }),
    getAdminUsers: builder.query<{ success?: boolean; users?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.USERS,
    }),
    updateAdminUserStatus: builder.mutation<
      unknown,
      { id: string; status: 'active' | 'suspended' | 'banned' }
    >({
      query: ({ id, status }) => ({
        url: API_ENDPOINTS.ADMIN.USER_STATUS(id),
        method: 'POST',
        body: { status },
      }),
    }),
    toggleAdminUserVerification: builder.mutation<unknown, { id: string; isVerified: boolean }>({
      query: ({ id, isVerified }) => ({
        url: API_ENDPOINTS.ADMIN.USER_VERIFICATION(id),
        method: 'POST',
        body: { isVerified },
      }),
    }),
    getAdminVerificationRequests: builder.query<{ success?: boolean; requests?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.VERIFICATION_REQUESTS,
    }),
    reviewAdminVerificationRequest: builder.mutation<
      unknown,
      { id: string; status: 'approved' | 'rejected'; note?: string }
    >({
      query: ({ id, status, note }) => ({
        url: API_ENDPOINTS.ADMIN.VERIFICATION_REVIEW(id),
        method: 'POST',
        body: { status, note },
      }),
    }),
    removeAdminPost: builder.mutation<unknown, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: API_ENDPOINTS.ADMIN.REMOVE_POST(id),
        method: 'POST',
        body: reason ? { reason } : undefined,
      }),
    }),
    getAdminReports: builder.query<{ success?: boolean; reports?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.REPORTS,
    }),
    resolveAdminReport: builder.mutation<
      unknown,
      { id: string; action: 'resolved' | 'dismissed'; note?: string }
    >({
      query: ({ id, action, note }) => ({
        url: API_ENDPOINTS.ADMIN.REPORT_BY_ID(id),
        method: 'POST',
        body: { action, note },
      }),
    }),
    getAdminAuditLogs: builder.query<{ success?: boolean; logs?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.AUDIT_LOGS,
    }),

    // ================= V2.2 EXTENDED ENDPOINTS =================
    generate2faRecoveryCodes: builder.mutation<{ success?: boolean; codes?: string[] }, void>({
      query: () => ({ url: API_ENDPOINTS.AUTH.TWO_FA_RECOVERY_CODES, method: 'POST' }),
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
    getUserHighlights: builder.query<{ success?: boolean; highlights?: unknown[] }, string>({
      query: (id) => API_ENDPOINTS.USERS.HIGHLIGHTS(id),
      providesTags: ['Profile'],
    }),
    getTimeSpent: builder.query<{ success?: boolean; todaySeconds?: number; averageSeconds?: number }, void>({
      query: () => API_ENDPOINTS.USERS.TIME_SPENT,
    }),
    logTimeSpent: builder.mutation<unknown, { seconds: number }>({
      query: (body) => ({ url: API_ENDPOINTS.USERS.TIME_SPENT, method: 'POST', body }),
    }),
    updateDataSaverPreference: builder.mutation<unknown, { dataSaver: boolean }>({
      query: (body) => ({ url: API_ENDPOINTS.USERS.PREFERENCES_DATA_SAVER, method: 'PATCH', body }),
      invalidatesTags: ['Profile'],
    }),
    getSecurityEmails: builder.query<{ success?: boolean; emails?: unknown[] }, void>({
      query: () => API_ENDPOINTS.USERS.SECURITY_EMAILS,
    }),
    updateVerificationVisibility: builder.mutation<unknown, { showVerifiedBadge: boolean }>({
      query: (body) => ({ url: API_ENDPOINTS.USERS.VERIFICATION_VISIBILITY, method: 'PATCH', body }),
      invalidatesTags: ['Auth', 'Profile'],
    }),
    createSupportTicket: builder.mutation<
      unknown,
      { subject: string; description: string; category?: string }
    >({
      query: (body) => ({ url: API_ENDPOINTS.SUPPORT.TICKETS, method: 'POST', body }),
    }),
    getSupportTickets: builder.query<{ success?: boolean; tickets?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SUPPORT.TICKETS,
    }),
    getSupportTicketById: builder.query<{ success?: boolean; ticket?: unknown }, string>({
      query: (id) => API_ENDPOINTS.SUPPORT.TICKET_BY_ID(id),
    }),
    getNewSocialRequests: builder.query<{ success?: boolean; count?: number; requests?: unknown[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.REQUESTS_NEW,
      providesTags: ['Notifications'],
    }),
    getSocialSuggestions: builder.query<{ success?: boolean; users?: AuthUser[]; suggestions?: AuthUser[] }, void>({
      query: () => API_ENDPOINTS.SOCIAL.SUGGESTIONS,
      providesTags: ['Profile'],
    }),
    getCloseFriends: builder.query<{ success?: boolean; users?: AuthUser[] }, void>({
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
    getRestrictedUsers: builder.query<{ success?: boolean; users?: AuthUser[] }, void>({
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
    createHighlight: builder.mutation<unknown, { title: string; storyIds?: string[]; coverUrl?: string }>({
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
    getAnalyticsOverview: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ANALYTICS.OVERVIEW,
    }),
    getPostAnalytics: builder.query<unknown, string>({
      query: (postId) => API_ENDPOINTS.ANALYTICS.POST_BY_ID(postId),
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
    voteDebate: builder.mutation<unknown, { id: string; optionId: string }>({
      query: ({ id, optionId }) => ({
        url: API_ENDPOINTS.DEBATES.VOTE(id),
        method: 'POST',
        body: { optionId },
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
    adminRegister: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.REGISTER, method: 'POST', body }),
    }),
    adminRecoverPassword: builder.mutation<unknown, { email: string }>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.RECOVER_PASSWORD, method: 'POST', body }),
    }),
    adminUnlock: builder.mutation<unknown, { password: string }>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.UNLOCK, method: 'POST', body }),
    }),
    getAdminMe: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.ME,
    }),
    updateAdminMe: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.ME, method: 'PATCH', body }),
    }),
    getAdminWorkspaces: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.WORKSPACES,
    }),
    adminSearch: builder.query<unknown, string>({
      query: (q) => ({ url: API_ENDPOINTS.ADMIN.SEARCH, params: { q } }),
    }),
    getAdminNotifications: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.NOTIFICATIONS,
    }),
    markAllAdminNotificationsRead: builder.mutation<unknown, void>({
      query: () => ({ url: API_ENDPOINTS.ADMIN.NOTIFICATIONS_READ_ALL, method: 'PATCH' }),
    }),
    deleteAdminUser: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.ADMIN.USER_BY_ID(id), method: 'DELETE' }),
    }),
    getAdminModerationPosts: builder.query<unknown, { status?: string } | void>({
      query: (params) => ({ url: API_ENDPOINTS.ADMIN.MODERATION_POSTS, params: params || undefined }),
    }),
    moderateAdminPost: builder.mutation<unknown, { id: string; action: 'approve' | 'flag' | 'remove' }>({
      query: ({ id, action }) => ({
        url: API_ENDPOINTS.ADMIN.MODERATION_POST_BY_ID(id),
        method: 'PATCH',
        body: { action },
      }),
    }),
    getAdminVideos: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.VIDEOS,
    }),
    updateAdminVideo: builder.mutation<unknown, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({ url: API_ENDPOINTS.ADMIN.VIDEO_BY_ID(id), method: 'PATCH', body }),
    }),
    getAdminLiveStreams: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.LIVE_STREAMS,
    }),
    terminateAdminLiveStream: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.ADMIN.LIVE_STREAM_TERMINATE(id), method: 'POST' }),
    }),
    getAdminEvents: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.EVENTS,
    }),
    updateAdminEventStatus: builder.mutation<unknown, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: API_ENDPOINTS.ADMIN.EVENT_STATUS(id),
        method: 'PATCH',
        body: { status },
      }),
    }),
    getAdminHashtags: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.HASHTAGS,
    }),
    pinAdminHashtag: builder.mutation<unknown, { tag: string; pinned: boolean }>({
      query: ({ tag, pinned }) => ({
        url: API_ENDPOINTS.ADMIN.HASHTAG_PIN(tag),
        method: 'PATCH',
        body: { pinned },
      }),
    }),
    getAdminCommunities: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.COMMUNITIES,
    }),
    verifyAdminCommunity: builder.mutation<unknown, { id: string; verified: boolean }>({
      query: ({ id, verified }) => ({
        url: API_ENDPOINTS.ADMIN.COMMUNITY_VERIFY(id),
        method: 'PATCH',
        body: { verified },
      }),
    }),
    getAdminBillingPlans: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.BILLING_PLANS,
    }),
    updateAdminBillingPlan: builder.mutation<unknown, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({
        url: API_ENDPOINTS.ADMIN.BILLING_PLAN_BY_ID(id),
        method: 'PATCH',
        body,
      }),
    }),
    getAdminBillingInvoices: builder.query<unknown, { status?: string } | void>({
      query: (params) => ({ url: API_ENDPOINTS.ADMIN.BILLING_INVOICES, params: params || undefined }),
    }),
    updateAdminBillingInvoiceStatus: builder.mutation<unknown, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: API_ENDPOINTS.ADMIN.BILLING_INVOICE_STATUS(id),
        method: 'PATCH',
        body: { status },
      }),
    }),
    getAdminFeatureFlags: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.FEATURE_FLAGS,
    }),
    toggleAdminFeatureFlag: builder.mutation<unknown, { key: string; enabled: boolean }>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.FEATURE_FLAGS, method: 'PATCH', body }),
    }),

    // ================= PUBLIC & ADMIN SETTINGS CONTENT =================
    getSettingsContentBundle: builder.query<
      {
        success?: boolean;
        about?: Record<string, unknown>;
        policies?: Array<Record<string, unknown>>;
        faqs?: Array<Record<string, unknown>>;
        helpTopics?: Array<Record<string, unknown>>;
      },
      void
    >({
      query: () => API_ENDPOINTS.CONTENT.SETTINGS,
    }),
    getPublicPolicies: builder.query<{ success?: boolean; policies?: Array<Record<string, unknown>> }, void>({
      query: () => API_ENDPOINTS.CONTENT.POLICIES,
    }),
    getPublicPolicyBySlug: builder.query<{ success?: boolean; policy?: Record<string, unknown> }, string>({
      query: (slug) => API_ENDPOINTS.CONTENT.POLICY_BY_SLUG(slug),
    }),
    getPublicFaqs: builder.query<
      { success?: boolean; faqs?: Array<Record<string, unknown>> },
      { q?: string; category?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.CONTENT.FAQS, params: params || undefined }),
    }),
    getPublicHelpTopics: builder.query<
      { success?: boolean; helpTopics?: Array<Record<string, unknown>> },
      { q?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.CONTENT.HELP_TOPICS, params: params || undefined }),
    }),
    getPublicHelpTopicBySlug: builder.query<{ success?: boolean; topic?: Record<string, unknown> }, string>({
      query: (slug) => API_ENDPOINTS.CONTENT.HELP_TOPIC_BY_SLUG(slug),
    }),
    getPublicAbout: builder.query<{ success?: boolean; about?: Record<string, unknown>; policies?: unknown[] }, void>({
      query: () => API_ENDPOINTS.CONTENT.ABOUT,
    }),
    getAdminPolicies: builder.query<{ success?: boolean; policies?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.CONTENT_POLICIES,
    }),
    createAdminPolicy: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_POLICIES, method: 'POST', body }),
    }),
    getAdminPolicyBySlug: builder.query<unknown, string>({
      query: (slug) => API_ENDPOINTS.ADMIN.CONTENT_POLICY_BY_SLUG(slug),
    }),
    updateAdminPolicy: builder.mutation<unknown, { slug: string; body: Record<string, unknown> }>({
      query: ({ slug, body }) => ({
        url: API_ENDPOINTS.ADMIN.CONTENT_POLICY_BY_SLUG(slug),
        method: 'PATCH',
        body,
      }),
    }),
    deleteAdminPolicy: builder.mutation<unknown, string>({
      query: (slug) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_POLICY_BY_SLUG(slug), method: 'DELETE' }),
    }),
    getAdminFaqs: builder.query<{ success?: boolean; faqs?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.CONTENT_FAQS,
    }),
    createAdminFaq: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_FAQS, method: 'POST', body }),
    }),
    updateAdminFaq: builder.mutation<unknown, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({
        url: API_ENDPOINTS.ADMIN.CONTENT_FAQ_BY_ID(id),
        method: 'PATCH',
        body,
      }),
    }),
    deleteAdminFaq: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_FAQ_BY_ID(id), method: 'DELETE' }),
    }),
    getAdminHelpTopics: builder.query<{ success?: boolean; helpTopics?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.CONTENT_HELP_TOPICS,
    }),
    createAdminHelpTopic: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_HELP_TOPICS, method: 'POST', body }),
    }),
    updateAdminHelpTopic: builder.mutation<unknown, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({
        url: API_ENDPOINTS.ADMIN.CONTENT_HELP_TOPIC_BY_ID(id),
        method: 'PATCH',
        body,
      }),
    }),
    deleteAdminHelpTopic: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_HELP_TOPIC_BY_ID(id), method: 'DELETE' }),
    }),
    getAdminAbout: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.CONTENT_ABOUT,
    }),
    updateAdminAbout: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_ABOUT, method: 'PATCH', body }),
    }),
    getPublicAppConfig: builder.query<
      {
        success?: boolean;
        maintenanceMode?: boolean;
        maintenanceMessage?: string;
        updateRequired?: boolean;
        updateAvailable?: boolean;
      },
      { platform?: 'web' | 'android' | 'ios'; version?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.CONTENT.APP_CONFIG, params: params || undefined }),
    }),
    getPublicBanners: builder.query<
      { success?: boolean; banners?: Array<Record<string, unknown>> },
      { platform?: 'web' | 'mobile' } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.CONTENT.BANNERS, params: params || undefined }),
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
      { mediaId: string; parts: Array<{ partNumber: number; etag: string }> }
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
    getAdminAppConfig: builder.query<unknown, void>({
      query: () => API_ENDPOINTS.ADMIN.CONTENT_APP_CONFIG,
    }),
    updateAdminAppConfig: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_APP_CONFIG, method: 'PATCH', body }),
    }),
    getAdminBanners: builder.query<{ success?: boolean; banners?: unknown[] }, void>({
      query: () => API_ENDPOINTS.ADMIN.CONTENT_BANNERS,
    }),
    createAdminBanner: builder.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_BANNERS, method: 'POST', body }),
    }),
    updateAdminBanner: builder.mutation<unknown, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({
        url: API_ENDPOINTS.ADMIN.CONTENT_BANNER_BY_ID(id),
        method: 'PATCH',
        body,
      }),
    }),
    deleteAdminBanner: builder.mutation<unknown, string>({
      query: (id) => ({ url: API_ENDPOINTS.ADMIN.CONTENT_BANNER_BY_ID(id), method: 'DELETE' }),
    }),
    getAdminSupportTickets: builder.query<
      { success?: boolean; tickets?: unknown[]; counts?: Record<string, number> },
      { status?: string; q?: string; limit?: number; offset?: number } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.ADMIN.SUPPORT_TICKETS, params: params || undefined }),
    }),
    updateAdminSupportTicket: builder.mutation<
      unknown,
      { id: string; status?: string; adminReply?: string }
    >({
      query: ({ id, ...body }) => ({
        url: API_ENDPOINTS.ADMIN.SUPPORT_TICKET_BY_ID(id),
        method: 'PATCH',
        body,
      }),
    }),
    getAdminAccountDeletions: builder.query<
      { success?: boolean; requests?: unknown[] },
      { status?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.ADMIN.ACCOUNT_DELETIONS, params: params || undefined }),
    }),
    processAdminAccountDeletion: builder.mutation<
      unknown,
      { id: string; action: 'cancel' | 'execute' }
    >({
      query: ({ id, action }) => ({
        url: API_ENDPOINTS.ADMIN.ACCOUNT_DELETION_BY_ID(id),
        method: 'PATCH',
        body: { action },
      }),
    }),
    getAdminAccountExports: builder.query<
      { success?: boolean; requests?: unknown[] },
      { status?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.ADMIN.ACCOUNT_EXPORTS, params: params || undefined }),
    }),
    updateAdminAccountExport: builder.mutation<
      unknown,
      { id: string; status: string; downloadUrl?: string }
    >({
      query: ({ id, ...body }) => ({
        url: API_ENDPOINTS.ADMIN.ACCOUNT_EXPORT_BY_ID(id),
        method: 'PATCH',
        body,
      }),
    }),
  }),
});

export const {
  useSendOtpMutation,
  useVerifyOtpMutation,
  useVerifyFirebasePhoneMutation,
  useLoginMutation,
  useVerifyLogin2faMutation,
  useSelectLoginAccountMutation,
  useRegisterMutation,
  useCheckUsernameQuery,
  useLazyCheckUsernameQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useGetMeQuery,
  useGetPublicUserQuery,
  useGetUserByUsernameQuery,
  useLazyGetUserByUsernameQuery,
  useSearchUsersQuery,
  useLazySearchUsersQuery,
  useLogoutMutation,
  useRefreshTokenMutation,
  useGetHomeFeedQuery,
  useGetVerifiedFeedQuery,
  useGetGlobalPulseFeedQuery,
  useGetGhostNotesFeedQuery,
  useGetStoriesQuery,
  useGetArchivedStoriesQuery,
  useSearchPostsQuery,
  useLazySearchPostsQuery,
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
  useDeleteCommentMutation,
  useGetStoryCommentsQuery,
  useAddStoryCommentMutation,
  useDeleteStoryCommentMutation,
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
  useGlobalSearchQuery,
  useLazyGlobalSearchQuery,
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
  useGetHealthQuery,
  useSyncPostReactMutation,
  useCreatePaymentOrderMutation,
  useGetPaymentOrdersQuery,
  useGetPaymentOrderByIdQuery,
  useVerifyPaymentOrderMutation,
  useRefundPaymentOrderMutation,
  useAdminBootstrapMutation,
  useAdminLoginMutation,
  useGetAdminDashboardQuery,
  useGetAdminUsersQuery,
  useUpdateAdminUserStatusMutation,
  useToggleAdminUserVerificationMutation,
  useGetAdminVerificationRequestsQuery,
  useReviewAdminVerificationRequestMutation,
  useRemoveAdminPostMutation,
  useGetAdminReportsQuery,
  useResolveAdminReportMutation,
  useGetAdminAuditLogsQuery,
  useGenerate2faRecoveryCodesMutation,
  useGetUsersDirectoryQuery,
  useGetUserTaggedPostsQuery,
  useGetUserHighlightsQuery,
  useGetTimeSpentQuery,
  useLogTimeSpentMutation,
  useUpdateDataSaverPreferenceMutation,
  useGetSecurityEmailsQuery,
  useUpdateVerificationVisibilityMutation,
  useCreateSupportTicketMutation,
  useGetSupportTicketsQuery,
  useGetSupportTicketByIdQuery,
  useGetNewSocialRequestsQuery,
  useGetSocialSuggestionsQuery,
  useGetCloseFriendsQuery,
  useToggleCloseFriendMutation,
  useGetRestrictedUsersQuery,
  useToggleRestrictUserMutation,
  useGetBookmarkedCommunitiesQuery,
  useBookmarkCommunityMutation,
  useRequestCommunityJoinMutation,
  useGetCommunityRequestsQuery,
  useApproveCommunityRequestMutation,
  useUpdateCommunityMemberRoleMutation,
  useRemoveCommunityMemberMutation,
  useCreateHighlightMutation,
  useUpdateHighlightMutation,
  useDeleteHighlightMutation,
  useGetDraftsQuery,
  useCreateDraftMutation,
  useUpdateDraftMutation,
  useDeleteDraftMutation,
  useGetScheduledPostsQuery,
  useCreateScheduledPostMutation,
  useDeleteScheduledPostMutation,
  useGetAudioTracksQuery,
  useGetTrendingAudioTracksQuery,
  useGetEventsQuery,
  useCreateEventMutation,
  useGetEventByIdQuery,
  useBookEventMutation,
  useGetTrendingHashtagsQuery,
  useGetHashtagPostsQuery,
  useFollowHashtagMutation,
  useGetAnalyticsOverviewQuery,
  useGetPostAnalyticsQuery,
  useGetDebatesQuery,
  useCreateDebateMutation,
  useGetDebateByIdQuery,
  useVoteDebateMutation,
  useAddDebateCommentMutation,
  useGetLikedPostsQuery,
  useSyncRepostMutation,
  useAdminRegisterMutation,
  useAdminRecoverPasswordMutation,
  useAdminUnlockMutation,
  useGetAdminMeQuery,
  useUpdateAdminMeMutation,
  useGetAdminWorkspacesQuery,
  useAdminSearchQuery,
  useGetAdminNotificationsQuery,
  useMarkAllAdminNotificationsReadMutation,
  useDeleteAdminUserMutation,
  useGetAdminModerationPostsQuery,
  useModerateAdminPostMutation,
  useGetAdminVideosQuery,
  useUpdateAdminVideoMutation,
  useGetAdminLiveStreamsQuery,
  useTerminateAdminLiveStreamMutation,
  useGetAdminEventsQuery,
  useUpdateAdminEventStatusMutation,
  useGetAdminHashtagsQuery,
  usePinAdminHashtagMutation,
  useGetAdminCommunitiesQuery,
  useVerifyAdminCommunityMutation,
  useGetAdminBillingPlansQuery,
  useUpdateAdminBillingPlanMutation,
  useGetAdminBillingInvoicesQuery,
  useUpdateAdminBillingInvoiceStatusMutation,
  useGetAdminFeatureFlagsQuery,
  useToggleAdminFeatureFlagMutation,
  useGetSettingsContentBundleQuery,
  useGetPublicPoliciesQuery,
  useGetPublicPolicyBySlugQuery,
  useGetPublicFaqsQuery,
  useGetPublicHelpTopicsQuery,
  useGetPublicHelpTopicBySlugQuery,
  useGetPublicAboutQuery,
  useGetAdminPoliciesQuery,
  useCreateAdminPolicyMutation,
  useGetAdminPolicyBySlugQuery,
  useUpdateAdminPolicyMutation,
  useDeleteAdminPolicyMutation,
  useGetAdminFaqsQuery,
  useCreateAdminFaqMutation,
  useUpdateAdminFaqMutation,
  useDeleteAdminFaqMutation,
  useGetAdminHelpTopicsQuery,
  useCreateAdminHelpTopicMutation,
  useUpdateAdminHelpTopicMutation,
  useDeleteAdminHelpTopicMutation,
  useGetAdminAboutQuery,
  useUpdateAdminAboutMutation,
  useGetPublicAppConfigQuery,
  useGetPublicBannersQuery,
  useGetAdminAppConfigQuery,
  useUpdateAdminAppConfigMutation,
  useGetAdminBannersQuery,
  useCreateAdminBannerMutation,
  useUpdateAdminBannerMutation,
  useDeleteAdminBannerMutation,
  useGetAdminSupportTicketsQuery,
  useUpdateAdminSupportTicketMutation,
  useGetAdminAccountDeletionsQuery,
  useProcessAdminAccountDeletionMutation,
  useGetAdminAccountExportsQuery,
  useUpdateAdminAccountExportMutation,
  useInitMultipartUploadMutation,
  useGetMultipartPartUrlMutation,
  useCompleteMultipartUploadMutation,
  useAbortMultipartUploadMutation,
  usePublishVisionVideoMutation,
  useGetVisionLongVideosQuery,
  useGetVisionContinueWatchingQuery,
  useGetVisionVideoByIdQuery,
  useSaveVisionProgressMutation,
} = infliqApi;
