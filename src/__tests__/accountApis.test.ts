import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('@/config/env', async (original) => {
  const { ENV } = await original<typeof import('@/config/env')>();
  return { ENV: { ...ENV, useMockApi: false } };
});

import { baseApi } from '@/services/api/baseApi';
import '@/services/api';
import { store } from '@/store';

type Endpoint = { initiate: (arg: unknown) => Parameters<typeof store.dispatch>[0] };
const endpoints = baseApi.endpoints as unknown as Record<string, Endpoint>;
const sent: Array<{ method: string; path: string; body: string }> = [];

beforeEach(() => {
  sent.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (request: Request) => {
    sent.push({
      method: request.method,
      path: new URL(request.url).pathname,
      body: await request.clone().text(),
    });
    return new Response('{"success":true}', { headers: { 'Content-Type': 'application/json' } });
  }));
});

it.each([
  ['cancelFollowRequest', 'user-1', 'DELETE', '/api/social/requests/user-1', ''],
  ['updateSocialPrivacy', { whoCanTag: 'none' }, 'PATCH', '/api/social/privacy', '{"whoCanTag":"none"}'],
  ['updateAccessibilityPreferences', { textSize: 'large' }, 'PATCH', '/api/users/me/preferences/accessibility', '{"textSize":"large"}'],
  ['cancelAccountDeletion', undefined, 'DELETE', '/api/users/me/delete-request', ''],
  ['syncShortLike', { shortId: 's1', unlike: true }, 'DELETE', '/api/engagement/posts/s1/like', ''],
  ['publishStudioPost', { postKind: 'hashtag', caption: 'Hi', mediaIds: [] }, 'POST', '/api/posts', '{"type":"ghost_note","caption":"Hi","location":"","visibility":"public","mediaIds":[]}'],
  ['getDataExports', undefined, 'GET', '/api/users/me/data-export', ''],
])('%s sends the documented request', async (name, arg, method, path, body) => {
  await store.dispatch(endpoints[name].initiate(arg));
  expect(sent).toEqual([{ method, path, body }]);
});

it('reports a network failure instead of answering with sample data', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => {
    throw new TypeError('Failed to fetch');
  }));
  const feed = (await store.dispatch(endpoints.getHomeFeed.initiate(undefined))) as { data?: unknown; isError?: boolean };
  expect(feed.data).toBeUndefined();
  expect(feed).toMatchObject({ isError: true });
  const login = (await store.dispatch(
    endpoints.login.initiate({ identifier: 'someone', password: 'Example123' })
  )) as { data?: unknown; error?: unknown };
  expect(login.data).toBeUndefined();
  expect(login.error).toMatchObject({ status: 'FETCH_ERROR' });
});
