import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { expect, it, vi } from 'vitest';

vi.mock('@/config/env', async (original) => {
  const { ENV } = await original<typeof import('@/config/env')>();
  return { ENV: { ...ENV, useMockApi: false } };
});
vi.mock('@/services/phoneOtpService', async (original) => ({
  ...(await original<typeof import('@/services/phoneOtpService')>()),
  confirmPhoneOtp: vi.fn(async () => 'id-token'),
}));

import { useAuthController } from '@/hooks/controllers/useAuthController';
import { store } from '@/store';

it('moves an SMS sign-in without an account to sign-up, then sends the password with the same proof', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const bodies: Array<Record<string, unknown>> = [];
  vi.stubGlobal('fetch', vi.fn(async (request: Request) => {
    bodies.push(await request.clone().json());
    return new Response(JSON.stringify({ success: true, isNewUser: true, phoneVerified: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }));
  const onPhoneNeedsSignUp = vi.fn();
  let auth!: ReturnType<typeof useAuthController>;
  function Probe() {
    auth = useAuthController({ onPhoneNeedsSignUp });
    return null;
  }
  const root = createRoot(document.createElement('div'));
  await act(async () => root.render(createElement(Provider, { store } as Parameters<typeof Provider>[0], createElement(Probe))));

  await act(async () => expect(await auth.loginWithSmsCode('9876543210', '246810')).toBeNull());
  expect(bodies).toEqual([{ idToken: 'id-token' }]);
  expect(onPhoneNeedsSignUp).toHaveBeenCalledOnce();
  expect(store.getState().auth.isAuthenticated).toBe(false);
  expect(auth.regMobile).toBe('+919876543210');
  expect(auth.regOtp).toBe('246810');

  await act(async () => {
    auth.setRegName('Test Person');
    auth.setRegUsername('test.person');
    auth.setRegPassword('Example123');
    auth.setRegConfirm('Example123');
  });
  await act(async () => auth.handleRegisterSubmit());
  expect(bodies[1]).toMatchObject({ idToken: 'id-token', username: 'test.person', password: 'Example123', createNew: true });
  await act(async () => root.unmount());
});
