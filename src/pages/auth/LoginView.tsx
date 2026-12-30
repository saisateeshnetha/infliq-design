/**
 * @module pages/auth/LoginView.tsx
 * Authentication view component (LoginView).
 */
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, UserCheck, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import heroFriends from '@/assets/hero-friends.png';
import iconMail from '@/assets/icon-mail.svg';
import iconKey from '@/assets/icon-key.svg';
import { BRAND_CONTENT, FOOTER_LINKS } from '@/constants/auth';
import type { useAuthController } from '@/hooks/controllers/useAuthController';
import type { FooterLink } from '@/types';
import { CountryCode } from '@/components/common/CountryCode';
import { BrandMark } from '@/components/common/BrandMark';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { PhoneLoginModal } from '@/pages/auth/components/PhoneLoginModal';

interface LoginViewProps {
  auth: ReturnType<typeof useAuthController>;
  isDark: boolean;
  onToggleTheme: () => void;
  onForgotPassword: () => void;
  onSignUp: () => void;
  onFooterNavigate: (link: FooterLink) => void;
}

export function LoginView({
  auth,
  isDark,
  onToggleTheme,
  onForgotPassword,
  onSignUp,
  onFooterNavigate,
}: LoginViewProps) {
  const [smsLogin, setSmsLogin] = useState(false);
  const handleSubmit = (e: FormEvent) => {
    void auth.handleLoginSubmit(e);
  };
  const idErr = auth.loginFieldErrors.identifier?.trim();
  const pwdErr = auth.loginFieldErrors.password?.trim();
  const hasIdErr = Boolean(auth.loginFieldErrors.identifier);
  const hasPwdErr = Boolean(auth.loginFieldErrors.password);

  return (
    <div className="min-h-screen bg-white text-black transition-colors dark:bg-[#0b0f1a] dark:text-slate-100">
      {/* Floating Theme Toggle on Login */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} compact />
      </div>

      {/* ================= DESKTOP & TABLET VIEW (md+) ================= */}
      <main className="hidden md:grid min-h-screen grid-cols-1 lg:grid-cols-[1.32fr_1px_0.92fr] items-stretch">
        {/* Figma Top soft ambient wash */}
        <div className="pointer-events-none fixed inset-x-0 top-0 h-[260px] bg-gradient-to-b from-[#f1f1f1]/90 via-white/30 to-transparent dark:from-[#16132b]/80" />

        {/* Left Brand Hero */}
        <section className="relative z-10 flex flex-col justify-between gap-5 px-8 pt-10 pb-7 lg:pl-12 lg:pr-10">
          <div className="relative flex min-h-[260px] flex-1 lg:min-h-[540px] items-center overflow-hidden rounded-[26px] px-12 xl:px-[72px]">
            <img
              src={heroFriends}
              alt="Friends smiling together"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 mix-blend-multiply"
              style={{
                backgroundImage:
                  'linear-gradient(146deg, rgb(0, 20, 135) 6.3%, rgb(112, 64, 189) 112.6%)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080638]/30 to-transparent" />

            <h1 className="relative z-10 max-w-[515px] text-4xl xl:text-[62px] leading-[1.15] font-light tracking-[-0.02em] text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)]">
              {BRAND_CONTENT.taglinePrefix}
              <strong className="font-bold">{BRAND_CONTENT.taglineHighlightPrimary}</strong>{' '}
              <strong className="font-bold">{BRAND_CONTENT.taglineHighlightSecondary}</strong>
              {BRAND_CONTENT.taglineSuffix}
            </h1>
          </div>

          <footer className="flex flex-col items-center gap-2.5 text-[13px] font-medium text-[#737373] dark:text-slate-400">
            <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              {FOOTER_LINKS.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => onFooterNavigate(link)}
                  className="transition hover:text-[#6d26f3] dark:hover:text-[#a78bfa] cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </nav>
            <p className="text-[12.5px] text-[#737373] dark:text-slate-500">
              {BRAND_CONTENT.copyright}
            </p>
          </footer>
        </section>

        {/* Vertical Dashed Divider */}
        <div className="my-12 hidden lg:block border-l border-dashed border-[#c7c7c7] dark:border-white/15" />

        {/* Right Sign In Column */}
        <section className="relative z-10 flex items-center justify-center px-8 py-12">
          <div className="w-full max-w-[413px]">
            <div className="mb-9">
              <BrandMark variant="login-badge" isDark={isDark} />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <div>
                <label
                  className={`block min-h-[54px] rounded-[10px] border bg-[#fcfcfc] px-4 py-1.5 transition dark:bg-[#111827] ${
                    hasIdErr
                      ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                      : 'border-[#a9a9a9] focus-within:border-[#6d26f3] focus-within:ring-3 focus-within:ring-[#c7d2ff] dark:border-white/20 dark:focus-within:border-[#7c3aed] dark:focus-within:ring-[#5f03ff]/30'
                  }`}
                >
                  <span className="block text-[12px] font-normal text-[#8a8a8a] dark:text-slate-400">
                    Username / Email / Mobile
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <CountryCode value={auth.identifier} />
                    <input
                      type="text"
                      autoComplete="username"
                      value={auth.identifier}
                      onChange={(e) => auth.setIdentifier(e.target.value)}
                      placeholder="Michel.jordan@mail.com"
                      className="w-full bg-transparent text-[15px] font-medium text-black outline-none placeholder:text-slate-400 dark:text-white"
                    />
                  </span>
                </label>
                {idErr && <p className="mt-1 text-xs font-medium text-rose-600">{idErr}</p>}
              </div>

              <div>
                <label
                  className={`block min-h-[54px] rounded-[10px] border bg-[#fcfcfc] px-4 py-1.5 transition dark:bg-[#111827] ${
                    hasPwdErr
                      ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                      : 'border-[#a9a9a9] focus-within:border-[#6d26f3] focus-within:ring-3 focus-within:ring-[#c7d2ff] dark:border-white/20 dark:focus-within:border-[#7c3aed] dark:focus-within:ring-[#5f03ff]/30'
                  }`}
                >
                  <span className="block text-[12px] font-normal text-[#8a8a8a] dark:text-slate-400">
                    Password
                  </span>
                  <div className="mt-0.5 flex items-center gap-2">
                    <input
                      type={auth.showPassword ? 'text' : 'password'}
                      value={auth.password}
                      onChange={(e) => auth.setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full bg-transparent text-[15px] font-medium text-black outline-none placeholder:text-slate-400 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={auth.toggleShowPassword}
                      className="text-slate-500 hover:text-[#6d26f3] dark:text-slate-400 cursor-pointer"
                      aria-label={auth.showPassword ? 'Hide password' : 'Show password'}
                    >
                      {auth.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>
                {pwdErr && <p className="mt-1 text-xs font-medium text-rose-600">{pwdErr}</p>}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="text-[15.5px] font-bold text-[#6d26f3] hover:underline dark:text-[#a78bfa] cursor-pointer"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => setSmsLogin(true)}
                  className="text-[15.5px] font-bold text-[#6d26f3] hover:underline dark:text-[#a78bfa] cursor-pointer"
                >
                  Use SMS code
                </button>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-[15.5px] font-medium text-[#9f9f9f] dark:text-slate-400">
                  Remember sign in details
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={auth.rememberMe}
                  onClick={auth.toggleRememberMe}
                  className={`relative h-[34px] w-[61px] rounded-full p-1 transition cursor-pointer ${
                    auth.rememberMe ? 'bg-[#5f03ff]' : 'bg-[#d4d4d8] dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block h-[26px] w-[26px] rounded-full bg-white shadow transition-transform ${
                      auth.rememberMe ? 'translate-x-[27px]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <button
                type="submit"
                className="h-[51px] w-full rounded-[10px] border border-[#6d26f3] text-[16px] font-semibold text-white shadow-md shadow-[#5f03ff]/20 transition hover:opacity-95 cursor-pointer"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgb(109, 38, 243) 0%, rgb(60, 0, 174) 120%)',
                }}
              >
                Sign in
              </button>

              <div className="flex items-center gap-3 py-1.5 text-[15px] font-bold text-[#7f7f7f]">
                <span className="h-px flex-1 bg-[#d9d9d9] dark:bg-white/15" />
                <span>OR</span>
                <span className="h-px flex-1 bg-[#d9d9d9] dark:bg-white/15" />
              </div>

              <p className="text-center text-[15.5px] font-medium text-[#9f9f9f] dark:text-slate-400">
                Don’t have an account?{' '}
                <button
                  type="button"
                  onClick={onSignUp}
                  className="font-bold text-[#6d26f3] hover:underline dark:text-[#a78bfa] cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            </form>
          </div>
        </section>
      </main>

      {smsLogin && <PhoneLoginModal auth={auth} onClose={() => setSmsLogin(false)} />}

      {/* ================= 2FA & MULTI-ACCOUNT MODALS ================= */}
      {auth.challengeToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={auth.handleVerify2faSubmit}
            className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[380px] max-h-[calc(100dvh-32px)] overflow-y-auto space-y-4 rounded-[24px] bg-white p-6 text-black shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827] dark:text-white"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">Two-Factor Verification</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enter your 6-digit verification code
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={auth.clear2faChallenge}
                aria-label="Cancel 2FA"
                className="rounded-full p-1 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="flex h-12 items-center gap-2.5 rounded-xl border border-slate-300 px-3.5 focus-within:border-[#5f03ff] dark:border-white/15">
              <KeyRound className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={auth.twoFactorCode}
                onChange={(e) => auth.setTwoFactorCode(e.target.value.trim())}
                placeholder="6-digit code"
                className="w-full bg-transparent text-sm outline-none"
                autoFocus
              />
            </label>
            <button
              type="submit"
              disabled={auth.isVerifying2fa}
              className="h-11 w-full rounded-xl bg-[#5f03ff] text-sm font-semibold text-white hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer"
            >
              {auth.isVerifying2fa ? 'Verifying...' : 'Verify & Sign in'}
            </button>
          </form>
        </div>
      )}

      {auth.selectionToken && auth.loginAccounts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[400px] max-h-[calc(100dvh-32px)] overflow-y-auto space-y-4 rounded-[24px] bg-white p-6 text-black shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827] dark:text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff]">
                  <UserCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">Choose Account</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Multiple accounts match your credentials
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={auth.clearAccountSelection}
                aria-label="Cancel account selection"
                className="rounded-full p-1 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {auth.loginAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  disabled={auth.isSelectingAccount}
                  onClick={() => auth.handleSelectLoginAccount(acc.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-black/10 p-2.5 text-left transition hover:border-[#5f03ff] hover:bg-[#f2eefd]/40 disabled:opacity-60 dark:border-white/10 dark:hover:bg-white/5 cursor-pointer"
                >
                  <img
                    src={acc.avatar || defaultAvatar}
                    alt={acc.name || acc.username}
                    className="h-10 w-10 rounded-full object-cover bg-[#f2eefd]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{acc.name || acc.username}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      @{acc.username}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= MOBILE VIEW (< md) ================= */}
      <main className="relative flex md:hidden min-h-screen flex-col justify-between overflow-hidden bg-[#140d5c]">
        <img
          src={heroFriends}
          alt="Friends smiling together"
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
        <div
          className="absolute inset-0 mix-blend-multiply"
          style={{
            backgroundImage:
              'linear-gradient(146deg, rgb(0, 20, 135) 6%, rgb(112, 64, 189) 113%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45" />

        <header className="relative z-10 space-y-5 px-5 pt-20 pb-6">
          <BrandMark variant="mobile-hero" isDark />
          <h1 className="text-[36px] leading-[1.16] font-normal text-white drop-shadow">
            {BRAND_CONTENT.taglinePrefix}
            <strong className="font-bold">
              {BRAND_CONTENT.taglineHighlightPrimary} {BRAND_CONTENT.taglineHighlightSecondary}
            </strong>
            {BRAND_CONTENT.taglineSuffix}
          </h1>
        </header>

        <section className="relative z-10 px-4 pb-5">
          <div className="rounded-[32px] bg-white p-7 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]">
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <div>
                <label
                  className={`flex h-[54px] items-center gap-2.5 rounded-[15px] border bg-white px-3.5 shadow-xs dark:bg-[#141226] ${
                    hasIdErr
                      ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                      : 'border-slate-300 focus-within:border-[#5f03ff] dark:border-white/20'
                  }`}
                >
                  <img src={iconMail} alt="" className="h-5 w-5 shrink-0 opacity-75 dark:invert" />
                  <CountryCode value={auth.identifier} />
                  <input
                    type="text"
                    autoComplete="username"
                    value={auth.identifier}
                    onChange={(e) => auth.setIdentifier(e.target.value)}
                    placeholder="olivia@email.com"
                    className="w-full bg-transparent text-base text-black outline-none placeholder:text-slate-500 dark:text-white"
                  />
                </label>
                {idErr && <p className="mt-1 text-xs font-medium text-rose-600">{idErr}</p>}
              </div>

              <div>
                <label
                  className={`flex h-[54px] items-center gap-2.5 rounded-[15px] border bg-white px-3.5 shadow-xs dark:bg-[#141226] ${
                    hasPwdErr
                      ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-3 focus-within:ring-rose-500/20'
                      : 'border-slate-300 focus-within:border-[#5f03ff] dark:border-white/20'
                  }`}
                >
                  <img src={iconKey} alt="" className="h-5 w-5 shrink-0 opacity-75 dark:invert" />
                  <input
                    type={auth.showPassword ? 'text' : 'password'}
                    value={auth.password}
                    onChange={(e) => auth.setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full bg-transparent text-base text-black outline-none placeholder:text-slate-500 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={auth.toggleShowPassword}
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400 cursor-pointer"
                  >
                    {auth.showPassword ? 'Hide' : 'Show'}
                  </button>
                </label>
                {pwdErr && <p className="mt-1 text-xs font-medium text-rose-600">{pwdErr}</p>}
              </div>

              <button
                type="submit"
                className="h-[54px] w-full rounded-[10px] bg-[#5f03ff] text-base font-medium text-white shadow-md shadow-[#5f03ff]/30 hover:bg-[#4900cc] cursor-pointer"
              >
                Login
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={onForgotPassword}
                className="font-semibold text-[#5f03ff] dark:text-[#a78bfa] cursor-pointer"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={onSignUp}
                className="font-medium text-black underline underline-offset-4 dark:text-white cursor-pointer"
              >
                Create a New Account
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSmsLogin(true)}
              className="mt-4 block w-full text-center text-xs font-semibold text-[#5f03ff] dark:text-[#a78bfa] cursor-pointer"
            >
              Sign in with SMS code
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
