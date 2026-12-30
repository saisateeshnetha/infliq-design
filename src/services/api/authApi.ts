/**
 * @module services/api/authApi.ts
 * Sign-in, sign-up, codes, password, sessions and two-step security.
 */
import type { AuthUser, LoginRequest, LoginResponse, OtpSendRequest, OtpVerifyRequest, RegisterRequest, ResetPasswordRequest } from '@/types';
import { baseApi } from './baseApi';
import { API_ENDPOINTS } from './endpoints';

const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendOtp: builder.mutation<{ success: boolean; message: string; expiresInSeconds?: number }, OtpSendRequest>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.OTP_SEND,
        method: 'POST',
        body,
      }),
    }),
    verifyOtp: builder.mutation<{ success: boolean; verified?: boolean; verificationToken?: string; message?: string }, OtpVerifyRequest>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.OTP_VERIFY,
        method: 'POST',
        body,
      }),
    }),
    verifyFirebasePhone: builder.mutation<
      LoginResponse,
      { idToken: string; username?: string; name?: string; email?: string; password?: string; createNew?: boolean }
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
          verificationToken: payload.verificationToken,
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
    forgotPassword: builder.mutation<{ success: boolean; message: string; maskedTarget?: string }, { identifier?: string; channel?: 'email' | 'phone'; target?: string }>({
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
    generate2faRecoveryCodes: builder.mutation<{ success?: boolean; codes?: string[]; recoveryCodes?: string[] }, void>({
      query: () => ({ url: API_ENDPOINTS.AUTH.TWO_FA_RECOVERY_CODES, method: 'POST' }),
    }),
    getSecurityEmails: builder.query<{ success?: boolean; emails?: unknown[] }, void>({
      query: () => API_ENDPOINTS.USERS.SECURITY_EMAILS,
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
  useLogoutMutation,
  useRefreshTokenMutation,
  useGetSecuritySettingsQuery,
  useUpdateSecuritySettingsMutation,
  useGetAuthSessionsQuery,
  useRevokeSessionMutation,
  useRevokeAllOtherSessionsMutation,
  useGenerate2faRecoveryCodesMutation,
  useGetSecurityEmailsQuery,
} = authApi;
