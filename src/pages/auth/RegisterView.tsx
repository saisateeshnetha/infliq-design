/**
 * @module pages/auth/RegisterView.tsx
 * Authentication view component (RegisterView) with live OTP send & registration.
 */
import { useState } from 'react';
import {
  Smartphone,
  KeyRound,
  User,
  Mail,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { useAuthController } from '@/hooks/controllers/useAuthController';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useCheckUsernameQuery } from '@/services/api';
import { CountryCode } from '@/components/common/CountryCode';
import { BrandMark } from '@/components/common/BrandMark';
import { AuthSuccess } from './components/AuthSuccess';
import { ThemeToggle } from '@/components/common/ThemeToggle';

interface RegisterViewProps {
  auth: ReturnType<typeof useAuthController>;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToLogin: () => void;
}

export function RegisterView({ auth, isDark, onToggleTheme, onBackToLogin }: RegisterViewProps) {
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const trimmedUsername = auth.regUsername.trim();
  const debouncedRaw = useDebouncedValue(trimmedUsername, 350);
  const debouncedUsername = debouncedRaw.length >= 3 ? debouncedRaw : '';

  const {
    data: usernameCheck,
    isFetching: isCheckingUsername,
    isError: isUsernameCheckError,
  } = useCheckUsernameQuery(debouncedUsername, {
    skip: debouncedUsername.length < 3,
  });

  const showUsernameStatus =
    debouncedUsername.length >= 3 &&
    debouncedUsername === auth.regUsername.trim() &&
    !isUsernameCheckError;
  const isUsernameAvailable = Boolean(usernameCheck?.valid && usernameCheck?.available);
  const isUsernameUnavailable =
    showUsernameStatus &&
    !isCheckingUsername &&
    usernameCheck !== undefined &&
    !isUsernameAvailable;
  if (auth.regSuccess) {
    return (
      <AuthSuccess
        message="Registered Successfully"
        onDone={() => {
          auth.setRegSuccess(false);
          onBackToLogin();
        }}
      />
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 pt-20 pb-10 sm:pt-10 dark:bg-[#0b0f1a] dark:text-white">
      <div className="fixed top-4 left-4">
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-800 dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
      </div>
      <div className="fixed top-4 right-4">
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>

      <div className="w-full max-w-[330px] space-y-[52px]">
        <div className="text-center">
          <BrandMark variant="app-icon" />
          <h1 className="mt-7 text-[24px] leading-[29px] font-medium tracking-[-0.3px]">Registration Page</h1>
        </div>

        <form onSubmit={auth.handleRegisterSubmit} className="space-y-[13px]" noValidate>
          <div>
            <label
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.name
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <User strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <input
                type="text"
                value={auth.regName}
                onChange={(e) => auth.setRegName(e.target.value)}
                placeholder="Full Name"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
            </label>
            {auth.registerFieldErrors.name && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.registerFieldErrors.name}</p>
            )}
          </div>

          <div>
            <div
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white pl-3.5 pr-2 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.phone
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <Smartphone strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <CountryCode value={auth.regMobile} phoneOnly />
              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                maxLength={18}
                value={auth.regMobile}
                onChange={(e) => auth.setRegMobile(e.target.value)}
                placeholder="Mobile Number"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={auth.isSendingOtp}
                onClick={auth.handleSendRegisterOtp}
                className="shrink-0 rounded-lg bg-[#5f03ff]/10 px-3 py-1.5 text-xs font-semibold text-[#5f03ff] hover:bg-[#5f03ff]/20 disabled:opacity-50 dark:bg-[#5f03ff]/20 dark:text-[#b78aff] cursor-pointer"
              >
                {auth.isSendingOtp ? 'Sending...' : auth.otpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            </div>
            {auth.registerFieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.registerFieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.otp
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <KeyRound strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={auth.regOtp}
                onChange={(e) => auth.setRegOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="OTP"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
            </label>
            {auth.registerFieldErrors.otp && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.registerFieldErrors.otp}</p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.email
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <Mail strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <input
                type="email"
                value={auth.regEmail}
                onChange={(e) => auth.setRegEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
            </label>
            {auth.registerFieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.registerFieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.username || isUsernameUnavailable
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : showUsernameStatus && !isCheckingUsername && isUsernameAvailable
                    ? 'border-emerald-500 focus-within:border-emerald-500 focus-within:ring-3 focus-within:ring-emerald-500/20'
                    : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <User strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <input
                type="text"
                value={auth.regUsername}
                onChange={(e) => auth.setRegUsername(e.target.value)}
                placeholder="Username"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
              {showUsernameStatus &&
                (isCheckingUsername ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />
                ) : usernameCheck ? (
                  isUsernameAvailable ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  )
                ) : null)}
            </label>
            {auth.registerFieldErrors.username ? (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.registerFieldErrors.username}</p>
            ) : showUsernameStatus && !isCheckingUsername && usernameCheck ? (
              isUsernameAvailable ? (
                <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  @{usernameCheck.username || debouncedUsername} is available
                </p>
              ) : (
                <div className="mt-1 space-y-1.5">
                  <p className="text-xs font-medium text-rose-600">
                    {usernameCheck.reason ||
                      (usernameCheck.valid === false
                        ? usernameCheck.message || 'Invalid username format'
                        : 'Username is already taken')}
                  </p>
                  {Array.isArray(usernameCheck.suggestions) && usernameCheck.suggestions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">Try:</span>
                      {usernameCheck.suggestions.slice(0, 4).map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => auth.setRegUsername(suggestion)}
                          className="rounded-full bg-[#f2eefd] px-2.5 py-0.5 text-[11px] font-semibold text-[#5f03ff] transition hover:bg-[#e5ddfb] dark:bg-[#5f03ff]/20 dark:text-[#b794ff] cursor-pointer"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            ) : null}
          </div>

          <div>
            <label
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.password
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <KeyRound strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={auth.regPassword}
                onChange={(e) => auth.setRegPassword(e.target.value)}
                placeholder="Password"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="text-slate-400 hover:text-[#5f03ff] cursor-pointer"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </label>
            {auth.registerFieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.registerFieldErrors.password}</p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[55px] items-center gap-2 rounded-[15px] border bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition dark:bg-[#111827] ${
                auth.registerFieldErrors.confirmPassword
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-[#d0d5dd] focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <KeyRound strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#545f71] dark:text-slate-400" />
              <input
                type={showConfirmPwd ? 'text' : 'password'}
                value={auth.regConfirm}
                onChange={(e) => auth.setRegConfirm(e.target.value)}
                placeholder="Confirm Password"
                className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#667085] dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPwd((v) => !v)}
                aria-label={showConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                className="text-slate-400 hover:text-[#5f03ff] cursor-pointer"
              >
                {showConfirmPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </label>
            {auth.registerFieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {auth.registerFieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={auth.isRegistering}
            className="h-[55px] w-full rounded-[10px] bg-[#5f03ff] text-[16px] font-medium text-white hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer"
          >
            {auth.isRegistering ? 'Creating account...' : 'Register'}
          </button>
        </form>
      </div>
    </main>
  );
}
