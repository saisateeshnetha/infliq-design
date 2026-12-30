/**
 * @module services/api/adminApi.ts
 * Admin panel endpoints. The website does not import this file, so it adds nothing to the bundle.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
} = adminApi;
