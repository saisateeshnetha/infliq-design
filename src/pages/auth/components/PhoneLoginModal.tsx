/**
 * @module pages/auth/components/PhoneLoginModal.tsx
 * Sign in with a code sent by SMS.
 */
import { useState, type FormEvent } from 'react';
import type { useAuthController } from '@/hooks/controllers/useAuthController';
import { CountryCode } from '@/components/common/CountryCode';
import { INPUT_CLASS, ModalShell, PRIMARY_BTN, SMALL_BTN } from '@/components/common/ui';

interface PhoneLoginModalProps {
  auth: ReturnType<typeof useAuthController>;
  onClose: () => void;
}

export function PhoneLoginModal({ auth, onClose }: PhoneLoginModalProps) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    const message = await auth.sendLoginSms(phone);
    setError(message ?? '');
    if (!message) setSent(true);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sent) return send();
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code');
    const message = await auth.loginWithSmsCode(phone, code);
    if (message) setError(message);
    else onClose();
  };

  return (
    <ModalShell title="Sign in with SMS code" onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
        <label className="block text-xs font-semibold text-black dark:text-white">
          Mobile number
          <span className={`${INPUT_CLASS} flex items-center gap-2 font-normal focus-within:border-[#5f03ff]`}>
            <CountryCode value={phone} phoneOnly />
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={18}
              value={phone}
              disabled={sent}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full min-w-0 bg-transparent outline-none"
            />
          </span>
        </label>
        {sent && (
          <label className="block text-xs font-semibold text-black dark:text-white">
            Code from SMS
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit OTP"
              className={INPUT_CLASS}
            />
          </label>
        )}
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        <div className="flex items-center justify-end gap-2">
          {sent && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setCode('');
                  setError('');
                }}
                className={SMALL_BTN}
              >
                Change number
              </button>
              <button type="button" disabled={auth.isSendingOtp} onClick={() => void send()} className={SMALL_BTN}>
                Resend
              </button>
            </>
          )}
          <button type="submit" disabled={auth.isSendingOtp || auth.isConfirmingPhoneOtp} className={PRIMARY_BTN}>
            {auth.isSendingOtp ? 'Sending...' : auth.isConfirmingPhoneOtp ? 'Checking...' : sent ? 'Sign in' : 'Send code'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
