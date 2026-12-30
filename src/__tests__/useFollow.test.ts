import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider, type ProviderProps } from 'react-redux';
import { beforeEach, expect, it, vi } from 'vitest';

const requests: Array<{ unfollow?: boolean; finish: (ok: boolean) => void }> = [];
vi.mock('@/services/api', async (original) => ({
  ...(await original<object>()),
  useGetFollowingListQuery: () => ({ data: { following: [{ id: 'friend' }] } }),
  useSyncFollowProfileMutation: () => [
    ({ unfollow }: { unfollow?: boolean }) => ({
      unwrap: () =>
        new Promise((resolve, reject) => {
          requests.push({ unfollow, finish: (ok) => (ok ? resolve({}) : reject(new Error('refused'))) });
        }),
    }),
  ],
}));

import { useFollow } from '@/hooks/useFollow';
import { store } from '@/store';

let follow: ReturnType<typeof useFollow>;
function Probe({ show }: { show: (value: ReturnType<typeof useFollow>) => void }) {
  show(useFollow());
  return null;
}

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await act(async () =>
    createRoot(document.createElement('div')).render(
      createElement(
        Provider,
        { store } as ProviderProps,
        createElement(Probe, {
          show: (value) => {
            follow = value;
          },
        })
      )
    )
  );
  requests.length = 0;
});

it('reads the saved list, so someone already followed never shows Follow', () => {
  expect(follow.isFollowing('friend')).toBe(true);
  expect(follow.isFollowing('stranger')).toBe(false);
});

it('sends one request for four fast clicks and shows what the server has', async () => {
  act(() => {
    for (let i = 0; i < 4; i += 1) follow.setFollowing('u1', !follow.isFollowing('u1'));
  });
  expect(requests).toHaveLength(1);
  expect(follow.isFollowPending('u1')).toBe(true);
  await act(async () => requests[0]!.finish(true));
  expect(follow.isFollowPending('u1')).toBe(false);
  expect(follow.isFollowing('u1')).toBe(true);
});

it('goes back when the server refuses', async () => {
  act(() => follow.setFollowing('friend', false));
  expect(follow.isFollowing('friend')).toBe(false);
  await act(async () => requests[0]!.finish(false));
  expect(follow.isFollowing('friend')).toBe(true);
});
