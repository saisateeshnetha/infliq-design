import { configureStore } from '@reduxjs/toolkit';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/config/env', async (original) => {
  const mod = await original<typeof import('@/config/env')>();
  return { ...mod, ENV: { ...mod.ENV, useMockApi: false } };
});
vi.mock('@/lib/httpClient', () => ({ refreshAccessToken: vi.fn() }));

import { refreshAccessToken } from '@/lib/httpClient';
import { createSignedToken, loadPersistedSession, savePersistedSession } from '@/lib/tokenManager';
import { baseApi } from '@/services/api/baseApi';
import authReducer, { setRefreshedAccessToken } from '@/store/slices/authSlice';
import type { AuthUser } from '@/types';

const user = { id: 'u1', email: 'test@example.test', username: 'tester' } as AuthUser;
const oldAccess = createSignedToken(user, 'access', 3600).token;
const newAccess = createSignedToken(user, 'access', 7200).token;
const oldRefresh = createSignedToken(user, 'refresh', 3600).token;
const newRefresh = createSignedToken(user, 'refresh', 7200).token;

afterEach(() => vi.unstubAllGlobals());

it('keeps the rotated refresh token after a 401 renewal', async () => {
  const store = configureStore({
    reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (d) => d().concat(baseApi.middleware),
    preloadedState: {
      auth: { ...authReducer(undefined, { type: 'init' }), user, isAuthenticated: true },
    },
  });
  store.dispatch(setRefreshedAccessToken({ accessToken: oldAccess, refreshToken: oldRefresh }));
  vi.mocked(refreshAccessToken).mockImplementation(async () => {
    savePersistedSession({ ...loadPersistedSession(), accessToken: newAccess, refreshToken: newRefresh });
    return newAccess;
  });
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 401 }))
      .mockResolvedValue(new Response('{"ok":true}', { status: 200 }))
  );
  const api = baseApi.injectEndpoints({
    endpoints: (b) => ({ rotationProbe: b.query<unknown, void>({ query: () => '/probe' }) }),
  });

  await store.dispatch(api.endpoints.rotationProbe.initiate());

  expect(store.getState().auth.refreshToken).toBe(newRefresh);
  expect(loadPersistedSession().refreshToken).toBe(newRefresh);
});
