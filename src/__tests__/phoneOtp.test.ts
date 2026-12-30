import { beforeEach, expect, it, vi } from 'vitest';

const confirm = vi.fn();
vi.mock('@/lib/firebase', () => ({
  getFirebaseAuth: () => ({ useDeviceLanguage: vi.fn(), signOut: vi.fn().mockResolvedValue(undefined) }),
}));
vi.mock('firebase/auth', () => ({
  RecaptchaVerifier: class {
    clear = vi.fn();
  },
  signInWithPhoneNumber: vi.fn(async () => ({ confirm })),
}));

import { signInWithPhoneNumber } from 'firebase/auth';
import { confirmPhoneOtp, phoneOtpErrorMessage, sendPhoneOtp } from '@/services/phoneOtpService';
import { normalizeIdentifier, toE164 } from '@/utils/phone';

beforeEach(() => {
  confirm.mockReset().mockResolvedValue({ user: { getIdToken: async () => 'id-token' } });
});

it('adds the country code only when it is clear', () => {
  expect(toE164('98765 43210')).toBe('+919876543210');
  expect(toE164('919876543210')).toBe('+919876543210');
  expect(toE164('+44 7700 900123')).toBe('+447700900123');
  expect(toE164('12345')).toBeNull();
  expect(toE164('0000000000')).toBeNull();
  expect(normalizeIdentifier('(98765) 432-10')).toBe('+919876543210');
  expect(normalizeIdentifier(' vamsireddy ')).toBe('vamsireddy');
  expect(normalizeIdentifier('a@mail.com')).toBe('a@mail.com');
});

it('sends an SMS and returns the ID token, checking each code once', async () => {
  await sendPhoneOtp('9876543210');
  expect(vi.mocked(signInWithPhoneNumber).mock.calls[0][1]).toBe('+919876543210');
  expect(await confirmPhoneOtp('9876543210', '246810')).toBe('id-token');
  expect(await confirmPhoneOtp('9876543210', '246810')).toBe('id-token');
  expect(confirm).toHaveBeenCalledTimes(1);
});

it('rejects a code for a different number, and a wrong code', async () => {
  await sendPhoneOtp('9876543210');
  await expect(confirmPhoneOtp('9876543211', '246810')).rejects.toEqual({ code: 'auth/code-expired' });
  confirm.mockRejectedValue({ code: 'auth/invalid-verification-code' });
  await expect(confirmPhoneOtp('9876543210', '111111')).rejects.toBeTruthy();
  expect(phoneOtpErrorMessage({ code: 'auth/invalid-verification-code' })).toMatch(/Incorrect code/);
});
