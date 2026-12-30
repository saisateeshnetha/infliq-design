/**
 * @module services/api/baseApi.ts
 * RTK Query baseApi configuration with JWT auth headers and mock/live transport switching.
 */
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { ENV } from '@/config/env';
import { isRefreshRejected, refreshAccessToken } from '@/lib/httpClient';
import { isTokenValid, loadPersistedSession } from '@/lib/tokenManager';
import { handleMockApiRequest } from './mockApiRouter';

export const API_BASE_URL: string = ENV.apiBaseUrl;

interface AuthStateShape {
  auth?: {
    accessToken?: string | null;
    refreshToken?: string | null;
  };
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as AuthStateShape;
    const token = state.auth?.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('Accept', 'application/json');
    return headers;
  },
});

/** The server rotates the refresh token, so the store must take the new one along with the access token. */
function refreshedSession(accessToken: string) {
  const { refreshToken, expiresAt } = loadPersistedSession();
  return {
    accessToken,
    refreshToken: refreshToken ?? undefined,
    expiresAt: expiresAt ?? undefined,
  };
}

const baseQueryWithAuthAndFallback: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const state = api.getState() as AuthStateShape;
  const currentAccess = state.auth?.accessToken;
  const currentRefresh = state.auth?.refreshToken;

  // Proactive token refresh before expiry if refresh token is valid
  if (
    currentAccess &&
    !isTokenValid(currentAccess, ENV.tokenRefreshBufferMs) &&
    currentRefresh &&
    isTokenValid(currentRefresh)
  ) {
    const refreshed = await refreshAccessToken(currentAccess);
    if (refreshed) {
      api.dispatch({
        type: 'auth/setRefreshedAccessToken',
        payload: refreshedSession(refreshed),
      });
    }
  }

  if (ENV.useMockApi) {
    const mockResult = await handleMockApiRequest(args, api);
    if (mockResult !== null) {
      return mockResult;
    }
  }

  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshed = await refreshAccessToken(
      (api.getState() as AuthStateShape).auth?.accessToken
    );
    if (refreshed) {
      api.dispatch({
        type: 'auth/setRefreshedAccessToken',
        payload: refreshedSession(refreshed),
      });
      result = await rawBaseQuery(args, api, extraOptions);
    } else if (isRefreshRejected()) {
      api.dispatch({ type: 'auth/clearSession' });
    }
  }

  if (result.error && result.error.status === 'FETCH_ERROR') {
    const mockResult = await handleMockApiRequest(args, api);
    if (mockResult !== null) {
      return mockResult;
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'infliqApi',
  baseQuery: baseQueryWithAuthAndFallback,
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  tagTypes: [
    'Auth',
    'Feed',
    'Explore',
    'Videos',
    'Community',
    'Messaging',
    'Notifications',
    'Profile',
  ],
  endpoints: () => ({}),
});
