/**
 * @module services/api/supportApi.ts
 * Help content, support tickets, payments, app config and banners.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const supportApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHealth: builder.query<{ status?: string; ok?: boolean }, void>({
      query: () => API_ENDPOINTS.HEALTH,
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
      { success?: boolean; topics?: Array<Record<string, unknown>>; helpTopics?: Array<Record<string, unknown>> },
      { q?: string } | void
    >({
      query: (params) => ({ url: API_ENDPOINTS.CONTENT.HELP_TOPICS, params: params || undefined }),
    }),
    getPublicHelpTopicBySlug: builder.query<
      { success?: boolean; topic?: Record<string, unknown>; helpTopic?: Record<string, unknown> },
      string
    >({
      query: (slug) => API_ENDPOINTS.CONTENT.HELP_TOPIC_BY_SLUG(slug),
    }),
    getPublicAbout: builder.query<{ success?: boolean; about?: Record<string, unknown>; policies?: unknown[] }, void>({
      query: () => API_ENDPOINTS.CONTENT.ABOUT,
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
  }),
});

export const {
  useGetHealthQuery,
  useCreatePaymentOrderMutation,
  useGetPaymentOrdersQuery,
  useGetPaymentOrderByIdQuery,
  useVerifyPaymentOrderMutation,
  useCreateSupportTicketMutation,
  useGetSupportTicketsQuery,
  useGetSupportTicketByIdQuery,
  useGetSettingsContentBundleQuery,
  useGetPublicPoliciesQuery,
  useGetPublicPolicyBySlugQuery,
  useGetPublicFaqsQuery,
  useGetPublicHelpTopicsQuery,
  useGetPublicHelpTopicBySlugQuery,
  useGetPublicAboutQuery,
  useGetPublicAppConfigQuery,
  useGetPublicBannersQuery,
} = supportApi;
