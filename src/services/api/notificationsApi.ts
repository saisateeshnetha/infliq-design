/**
 * @module services/api/notificationsApi.ts
 * Notifications, devices and notification preferences.
 */
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
    updateNotificationPreferences: builder.mutation<unknown, Record<string, boolean>>({
      query: (body) => ({
        url: API_ENDPOINTS.USERS.PREFERENCES_NOTIFICATIONS,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetNotificationsUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useRegisterNotificationDeviceMutation,
  useUnregisterNotificationDeviceMutation,
  useSendTestPushNotificationMutation,
  useGetEngagementActivityQuery,
  useRespondNotificationMutation,
  useUpdateNotificationPreferencesMutation,
} = notificationsApi;
