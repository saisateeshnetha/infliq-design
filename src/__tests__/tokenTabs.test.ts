import axios, { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('@/config/env', async (original) => {
  const mod = await original<typeof import('@/config/env')>();
  return { ...mod, ENV: { ...mod.ENV, useMockApi: false } };
});

import { isRefreshRejected, refreshAccessToken } from '@/lib/httpClient';
import { createSignedToken, loadPersistedSession, savePersistedSession } from '@/lib/tokenManager';
import { store } from '@/store';
import { setCredentials, updateAuthUser } from '@/store/slices/authSlice';
import type { AuthUser } from '@/types';

const user = { id: 'u1', email: 'test@example.test', username: 'tester' } as AuthUser;
const oldAccess = createSignedToken(user, 'access', 3600).token;
const newAccess = createSignedToken(user, 'access', 7200).token;
const refresh = createSignedToken(user, 'refresh', 7200).token;
const nextRefresh = createSignedToken(user, 'refresh', 9000).token;

const save = (accessToken: string) =>
  savePersistedSession({ accessToken, refreshToken: refresh, user, isAuthenticated: true, rememberMe: true });

beforeEach(() => save(oldAccess));
afterEach(() => vi.restoreAllMocks());

it('reuses a session that another tab already renewed', async () => {
  const post = vi.spyOn(axios, 'post');
  save(newAccess);
  expect(await refreshAccessToken(oldAccess)).toBe(newAccess);
  expect(post).not.toHaveBeenCalled();
});

it('renews and stores the new tokens when no other tab did', async () => {
  vi.spyOn(axios, 'post').mockResolvedValue({ data: { accessToken: newAccess, refreshToken: nextRefresh } });
  expect(await refreshAccessToken(oldAccess)).toBe(newAccess);
  expect(loadPersistedSession().refreshToken).toBe(nextRefresh);
});

it('treats only a refusal, not a network failure, as the end of the session', async () => {
  const post = vi.spyOn(axios, 'post').mockRejectedValue(new AxiosError('offline'));
  expect(await refreshAccessToken(oldAccess)).toBeNull();
  expect(isRefreshRejected()).toBe(false);
  post.mockRejectedValue(new AxiosError('no', '401', undefined, undefined, { status: 401 } as AxiosResponse));
  expect(await refreshAccessToken(oldAccess)).toBeNull();
  expect(isRefreshRejected()).toBe(true);
});

it('keeps renewed tokens when the store saves the profile afterwards', async () => {
  store.dispatch(setCredentials({ accessToken: oldAccess, refreshToken: refresh, user, rememberMe: true }));
  vi.spyOn(axios, 'post').mockResolvedValue({ data: { accessToken: newAccess, refreshToken: nextRefresh } });
  await refreshAccessToken(oldAccess);
  store.dispatch(updateAuthUser({ name: 'Tester' }));
  expect(loadPersistedSession().refreshToken).toBe(nextRefresh);
});
