/**
 * @module pages/settings/sections/PasswordSection.tsx
 * Change password.
 */
import toast from 'react-hot-toast';
import { KeyRound, Eye, EyeOff } from 'lucide-react';
import { changePasswordSchema, validateWithSchema } from '@/schemas/validationSchemas';
import { refreshAccessToken } from '@/lib/httpClient';
import { isTokenValid, loadPersistedSession } from '@/lib/tokenManager';
import { setRefreshedAccessToken } from '@/store/slices/authSlice';
import { ToggleRow, NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function PasswordSection({ panel }: { panel: SettingsPanelState }) {
  const {
    currentPwd,
    setCurrentPwd,
    newPwd,
    setNewPwd,
    confirmPwd,
    setConfirmPwd,
    showCurrentPwd,
    setShowCurrentPwd,
    showNewPwd,
    setShowNewPwd,
    showConfirmPwd,
    setShowConfirmPwd,
    pwdError,
    setPwdError,
    dispatch,
    authSession,
    setSettingsSection,
    showSaved,
    toggles,
    toggleSetting,
    ctrl,
  } = panel;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Password &amp; Security
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Keep your account safe and control where you’re logged in.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-4">
          <h2 className="text-[16px] font-bold text-black dark:text-white">Change password</h2>
          {[
            { label: 'Current password', ph: 'Enter current password', val: currentPwd, set: setCurrentPwd, show: showCurrentPwd, toggleShow: () => setShowCurrentPwd((s) => !s) },
            { label: 'New password', ph: 'Create a new password', val: newPwd, set: setNewPwd, show: showNewPwd, toggleShow: () => setShowNewPwd((s) => !s) },
            { label: 'Confirm new password', ph: 'Re-enter new password', val: confirmPwd, set: setConfirmPwd, show: showConfirmPwd, toggleShow: () => setShowConfirmPwd((s) => !s) },
          ].map((item) => (
            <label key={item.label} className="block">
              <span className="text-[13px] font-semibold text-black dark:text-white">
                {item.label}
              </span>
              <div className="mt-1.5 flex h-[52px] items-center gap-3 rounded-[15px] border border-[#d0d5dd] px-4 dark:border-white/15 dark:bg-[#111827]">
                <KeyRound className="h-4 w-4 shrink-0 text-[#475467] dark:text-slate-400" />
                <input
                  type={item.show ? 'text' : 'password'}
                  value={item.val}
                  onChange={(e) => item.set(e.target.value)}
                  placeholder={item.ph}
                  className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[#737373]"
                />
                <button
                  type="button"
                  onClick={item.toggleShow}
                  aria-label={item.show ? `Hide ${item.label}` : `Show ${item.label}`}
                  className="text-[#475467] hover:text-black dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  {item.show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
          ))}
          <p className="text-[11.5px] text-[#737373]">
            Use at least 8 characters, including letters and numbers.
          </p>
          {pwdError && (
            <p role="alert" className="text-xs font-semibold text-[#e11d48]">
              {pwdError}
            </p>
          )}
          <div className="flex items-center gap-5 pt-1">
            <button
              type="button"
              onClick={async () => {
                const check = validateWithSchema(changePasswordSchema, {
                  currentPassword: currentPwd,
                  newPassword: newPwd,
                  confirmPassword: confirmPwd,
                });
                if (!check.success) {
                  setPwdError(check.error);
                  return;
                }
                setPwdError('');
                try {
                  await ctrl.changePassword(currentPwd, newPwd, confirmPwd).unwrap();
                  setCurrentPwd('');
                  setNewPwd('');
                  setConfirmPwd('');
                  showSaved('Password updated successfully');
                } catch {
                  setPwdError('Current password is incorrect or update failed.');
                }
              }}
              className="h-[44px] rounded-[12px] bg-[#5f03ff] px-7 text-[13px] font-semibold text-white hover:bg-[#4900cc] cursor-pointer"
            >
              Update password
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-[16px] font-bold text-black dark:text-white">Extra protection</h2>
          <ToggleRow
            title="Two-factor authentication"
            subtitle="Add a second step when you log in."
            checked={toggles.twoFactor}
            onChange={() => toggleSetting('twoFactor')}
          />
          <ToggleRow
            title="Login alerts"
            subtitle="Get notified about unfamiliar logins."
            checked={toggles.loginAlerts}
            onChange={() => toggleSetting('loginAlerts')}
          />
          <div className="pt-4">
            <p className="text-[14px] font-semibold text-black dark:text-white">
              Recovery options
            </p>
            <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
              Keep your email and phone number up to date.
            </p>
            <button
              type="button"
              onClick={() => setSettingsSection('personal-info')}
              className="mt-4 h-[42px] rounded-full border border-[#d0d5dd] px-7 text-[13px] font-semibold text-black hover:border-[#5f03ff] dark:border-white/20 dark:text-white cursor-pointer"
            >
              Review details
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#ececf1] pt-5 dark:border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-black dark:text-white">
              Where you’re logged in
            </h2>
            <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
              Review active device sessions for your account.
            </p>
          </div>
          {ctrl.sessions.length > 1 && (
            <button
              type="button"
              onClick={async () => {
                await ctrl.revokeAllOtherSessions();
                showSaved('Signed out all other sessions');
              }}
              className="text-xs font-semibold text-[#e11d48] hover:underline cursor-pointer"
            >
              Sign out other devices
            </button>
          )}
        </div>
        <NavRow
          title="This browser"
          subtitle={
            isTokenValid(authSession.accessToken)
              ? 'Signed in on this device'
              : 'Your sign-in has expired. Tap to renew it.'
          }
          onClick={async () => {
            const next = await refreshAccessToken();
            if (next) {
              const renewed = loadPersistedSession();
              dispatch(
                setRefreshedAccessToken({
                  accessToken: next,
                  refreshToken: renewed.refreshToken ?? undefined,
                  expiresAt: renewed.expiresAt ?? undefined,
                })
              );
              showSaved('Sign-in renewed');
            } else {
              toast.error('Could not renew your sign-in. Please sign in again.');
            }
          }}
        />
        {(ctrl.sessions as Array<{ id: string; device_name?: string; ip_address?: string; last_active_at?: string }>).map(
          (sess) => (
            <NavRow
              key={sess.id}
              title={sess.device_name || 'Device session'}
              subtitle={`${sess.ip_address || 'IP'} · Last active ${
                sess.last_active_at ? new Date(sess.last_active_at).toLocaleString() : 'recently'
              } (click to revoke)`}
              onClick={async () => {
                await ctrl.revokeSession(sess.id);
                showSaved('Session revoked');
              }}
            />
          )
        )}
      </div>
    </div>
  );
}
