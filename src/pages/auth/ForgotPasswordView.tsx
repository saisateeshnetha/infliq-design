/**
 * @module pages/auth/ForgotPasswordView.tsx
 * Authentication view component (ForgotPasswordView) with forgot-password code request and reset.
 */
import { useState } from 'react';
import { Mail, KeyRound, CheckCircle2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import type { useAuthController } from '@/hooks/controllers/useAuthController';
import { CountryCode } from '@/components/common/CountryCode';
import { BrandMark } from '@/components/common/BrandMark';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { AccountPicker } from './components/AccountPicker';

interface ForgotPasswordViewProps {
  auth: ReturnType<typeof useAuthController>;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToLogin: () => void;
}

export function ForgotPasswordView({
  auth,
  isDark,
  onToggleTheme,
  onBackToLogin,
}: ForgotPasswordViewProps) {
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  if (auth.resetSuccess) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center dark:bg-[#0b0f1a] dark:text-white">
        <div className="fixed top-4 right-4">
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
        </div>
        <div className="w-full max-w-sm space-y-5 rounded-3xl border border-black/10 bg-white p-8 shadow-lg dark:border-white/10 dark:bg-[#111827]">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#5f03ff]" />
          <h1 className="text-2xl font-bold">Password Reset</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your password has been updated. Sign in with your new credentials.
          </p>
          <button
            type="button"
            onClick={() => {
              auth.setResetSuccess(false);
              onBackToLogin();
            }}
            className="h-12 w-full rounded-xl bg-[#5f03ff] font-semibold text-white hover:bg-[#4900cc] cursor-pointer"
          >
            Back to Sign in
          </button>
        </div>
      </main>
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

      <div className="w-full max-w-[380px] space-y-6">
        <div className="text-center">
          <BrandMark variant="login-badge" isDark={isDark} />
          <h1 className="mt-5 text-2xl font-bold">Reset password</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Request a verification code and choose a new password
          </p>
        </div>

        <form onSubmit={auth.handleResetSubmit} className="space-y-3.5" noValidate>
          <div>
            <div
              className={`flex h-[54px] items-center gap-2 rounded-[15px] border bg-white pl-4 pr-2 transition dark:bg-[#111827] ${
                auth.resetFieldErrors.target
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-slate-300 focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <Mail className="h-5 w-5 shrink-0 text-slate-400" />
              <CountryCode value={auth.resetTarget} />
              <input
                type="text"
                autoComplete="username"
                value={auth.resetTarget}
                onChange={(e) => auth.setResetTarget(e.target.value)}
                placeholder="Email or Mobile"
                className="w-full bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                disabled={auth.isSendingResetCode || auth.resetWait > 0}
                onClick={auth.handleSendResetCode}
                className="shrink-0 rounded-lg bg-[#5f03ff]/10 px-3 py-1.5 text-xs font-semibold text-[#5f03ff] hover:bg-[#5f03ff]/20 disabled:opacity-50 dark:bg-[#5f03ff]/20 dark:text-[#b78aff] cursor-pointer"
              >
                {auth.isSendingResetCode
                  ? 'Sending...'
                  : auth.resetWait > 0
                    ? `Resend in ${auth.resetWait}s`
                    : auth.resetCodeSent
                      ? 'Resend'
                      : 'Send Code'}
              </button>
            </div>
            {auth.resetFieldErrors.target && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.resetFieldErrors.target}</p>
            )}
            {auth.resetNotice && (
              <p
                role="status"
                className="mt-2 rounded-[10px] bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                {auth.resetNotice}
              </p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[54px] items-center gap-3 rounded-[15px] border bg-white px-4 transition dark:bg-[#111827] ${
                auth.resetFieldErrors.code
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-slate-300 focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <Mail className="h-5 w-5 text-slate-400" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={auth.resetCode}
                onChange={(e) => auth.setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="w-full bg-transparent text-sm outline-none"
              />
            </label>
            {auth.resetFieldErrors.code && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.resetFieldErrors.code}</p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[54px] items-center gap-3 rounded-[15px] border bg-white px-4 transition dark:bg-[#111827] ${
                auth.resetFieldErrors.password
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-slate-300 focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <KeyRound className="h-5 w-5 text-slate-400" />
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={auth.resetPassword}
                onChange={(e) => auth.setResetPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full bg-transparent text-sm outline-none"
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
            {auth.resetFieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{auth.resetFieldErrors.password}</p>
            )}
          </div>

          <div>
            <label
              className={`flex h-[54px] items-center gap-3 rounded-[15px] border bg-white px-4 transition dark:bg-[#111827] ${
                auth.resetFieldErrors.confirmPassword
                  ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                  : 'border-slate-300 focus-within:border-[#5f03ff] dark:border-slate-700'
              }`}
            >
              <KeyRound className="h-5 w-5 text-slate-400" />
              <input
                type={showConfirmPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={auth.resetConfirm}
                onChange={(e) => auth.setResetConfirm(e.target.value)}
                placeholder="Confirm password"
                className="w-full bg-transparent text-sm outline-none"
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
            {auth.resetFieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {auth.resetFieldErrors.confirmPassword}
              </p>
            )}
          </div>

          {auth.resetFieldErrors.form && (
            <p
              role="alert"
              className="rounded-[10px] bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
            >
              {auth.resetFieldErrors.form}
            </p>
          )}

          <button
            type="submit"
            disabled={auth.isResetting}
            className="h-[54px] w-full rounded-[10px] bg-[#5f03ff] font-semibold text-white hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer"
          >
            {auth.isResetting ? 'Updating...' : 'Reset'}
          </button>
        </form>
      </div>

      {auth.resetAccounts.length > 0 && (
        <AccountPicker
          hint="Which account's password do you want to reset?"
          accounts={auth.resetAccounts}
          busy={auth.isResetting}
          onPick={(id) => void auth.handleResetAccountPick(id)}
          onClose={auth.clearResetAccounts}
        />
      )}
    </main>
  );
}
