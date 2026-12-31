/**
 * @module lib/httpClient.ts
 * Configured Axios HTTP client with JWT auto-refresh, request tracing, regional headers, and retry backoff.
 */
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ENV } from '@/config/env';
import { notifyComingSoon } from '@/utils/comingSoon';
import { resolveMockEndpoint } from '@/services/api/mockApiRouter';
import { i18n } from './i18n';
import { generateRequestId } from '@/utils/security';
import {
  createSignedToken,
  decodeToken,
  isTokenValid,
  loadPersistedSession,
  savePersistedSession,
} from './tokenManager';

export const httpClient = axios.create({
  baseURL: ENV.apiBaseUrl,
  timeout: 12_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;
let refreshRejected = false;
let onRenewed: (() => void) | null = null;

/** Tells the store about every renewal, or it would later save its used-up tokens over the new ones. */
export function onSessionRenewed(listener: () => void): void {
  onRenewed = listener;
}

/** True when the last renewal was refused, not merely unreachable, so the session is really over. */
export function isRefreshRejected(): boolean {
  return refreshRejected;
}

/** Refresh tokens work once, so only one browser tab at a time may use the shared one. */
function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  return locks ? (locks.request('infliq-token-refresh', task) as Promise<T>) : task();
}

/** Renews the session. Pass the token that failed so a renewal made by another tab is reused. */
export async function refreshAccessToken(staleToken?: string | null): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = withRefreshLock(async () => {
    refreshRejected = false;
    const session = loadPersistedSession();
    if (!session.refreshToken || !isTokenValid(session.refreshToken) || !session.user) {
      refreshRejected = true;
      return null;
    }
    if (
      staleToken &&
      session.accessToken &&
      session.accessToken !== staleToken &&
      isTokenValid(session.accessToken, ENV.tokenRefreshBufferMs) &&
      decodeToken(session.accessToken)?.sub === decodeToken(staleToken)?.sub
    ) {
      return session.accessToken;
    }

    if (ENV.useMockApi) {
      const next = createSignedToken(session.user, 'access', 60 * 60);
      savePersistedSession({
        ...session,
        accessToken: next.token,
        expiresAt: next.expiresAt,
      });
      return next.token;
    }

    try {
      const res = await axios.post<{ accessToken: string; refreshToken?: string; expiresAt?: number }>(
        `${ENV.apiBaseUrl}/api/auth/refresh`,
        { refreshToken: session.refreshToken }
      );
      if (res.data?.accessToken) {
        savePersistedSession({
          ...session,
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken ?? session.refreshToken,
          expiresAt: res.data.expiresAt ?? Date.now() + 3600_000,
        });
        onRenewed?.();
        return res.data.accessToken;
      }
      return null;
    } catch (error) {
      const status = axios.isAxiosError(error) ? (error.response?.status ?? 0) : 0;
      refreshRejected = status === 400 || status === 401 || status === 403;
      const reason = axios.isAxiosError(error) ? error.response?.data?.code : undefined;
      console.warn(`Session renewal failed (${status}${reason ? ` ${reason}` : ''})`);
      return null;
    }
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

httpClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const session = loadPersistedSession();
  let token = session.accessToken;
  if (token && !isTokenValid(token, ENV.tokenRefreshBufferMs)) {
    token = (await refreshAccessToken(token)) ?? token;
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['Accept-Language'] = i18n.language || 'en-US';
  config.headers['X-Client-Region'] = ENV.region;
  config.headers['X-Client-Timezone'] =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  config.headers['X-Request-Id'] = generateRequestId();

  if (ENV.useMockApi) {
    config.adapter = async (reqConfig) => {
      const url = (reqConfig.url || '').replace(ENV.apiBaseUrl, '');
      let parsedBody: unknown = reqConfig.data;
      if (typeof reqConfig.data === 'string') {
        try {
          parsedBody = JSON.parse(reqConfig.data);
        } catch {
          parsedBody = undefined;
        }
      }
      const result = await resolveMockEndpoint(
        url,
        reqConfig.method || 'GET',
        parsedBody,
        token
      );
      if (result && 'error' in result) {
        const status = typeof result.error.status === 'number' ? result.error.status : 400;
        throw new AxiosError(
          'Mock API error',
          String(status),
          reqConfig,
          undefined,
          {
            data: result.error.data,
            status,
            statusText: 'Error',
            headers: {},
            config: reqConfig,
          }
        );
      }
      return {
        data: result?.data ?? { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: reqConfig,
      };
    };
  }

  return config;
});

/** When the server asks for a longer wait than this, the error is shown instead. */
const MAX_RETRY_AFTER_SEC = 15;
const TRANSIENT_STATUS = new Set([408, 429, 502, 503, 504]);

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean; _retryCount?: number })
      | undefined;

    if (!original) return Promise.reject(error);

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const failedToken = String(original.headers.Authorization ?? '').replace(/^Bearer /, '');
      const newToken = await refreshAccessToken(failedToken);
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return httpClient(original);
      }
    }

    const status = error.response?.status ?? 0;
    if (status === 501) {
      notifyComingSoon();
      return Promise.reject(error);
    }
    const retryCount = original._retryCount ?? 0;
    const isAuthRoute = (original.url || '').includes('/api/auth/');
    const isRead = (original.method || 'get').toLowerCase() === 'get';
    const retryAfterSec = Number(error.response?.headers?.['retry-after'] || NaN);
    const shouldRetry =
      !(status === 429 && isAuthRoute) &&
      (TRANSIENT_STATUS.has(status) || !error.response) &&
      // The server may have finished a change that timed out; repeating it could do it twice.
      (isRead || (status !== 504 && status !== 408)) &&
      !(retryAfterSec > MAX_RETRY_AFTER_SEC) &&
      retryCount < 2;
    if (shouldRetry) {
      original._retryCount = retryCount + 1;
      const delayMs = Number.isFinite(retryAfterSec)
        ? retryAfterSec * 1000
        : 300 * 2 ** retryCount + Math.floor(Math.random() * 120);
      await new Promise((r) => setTimeout(r, delayMs));
      return httpClient(original);
    }

    return Promise.reject(error);
  }
);
