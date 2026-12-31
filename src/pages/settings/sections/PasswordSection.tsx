/**
 * @module pages/settings/sections/PasswordSection.tsx
 * Change password.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Eye, EyeOff, Monitor, Smartphone } from 'lucide-react';
import { changePasswordSchema, validateWithSchema } from '@/schemas/validationSchemas';
import { refreshAccessToken } from '@/lib/httpClient';
import { isTokenValid, loadPersistedSession } from '@/lib/tokenManager';
import { formatTimeAgo } from '@/utils/apiShapes';
import { setRefreshedAccessToken } from '@/store/slices/authSlice';
import { SecurityExtrasPanel } from '@/pages/settings/components/SecurityExtrasPanel';
import {
  FOOTNOTE,
  GROUP_TITLE,
  NavRow,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SettingsHead,
  ToggleRow,
} from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

/** Change password fields and button. */
export function ChangePasswordForm({ panel }: { panel: SettingsPanelState }) {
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
    showSaved,
    ctrl,
    setSettingsSection,
  } = panel;

  return (
    <>
      {[
        { label: 'Current password', ph: 'Enter current password', val: currentPwd, set: setCurrentPwd, show: showCurrentPwd, toggleShow: () => setShowCurrentPwd((s) => !s) },
        { label: 'New password', ph: 'Create a new password', val: newPwd, set: setNewPwd, show: showNewPwd, toggleShow: () => setShowNewPwd((s) => !s) },
        { label: 'Confirm new password', ph: 'Re-enter new password', val: confirmPwd, set: setConfirmPwd, show: showConfirmPwd, toggleShow: () => setShowConfirmPwd((s) => !s) },
      ].map((item) => (
        <label key={item.label} className="block">
          <span className="block text-[12px] leading-4 font-medium text-[#595959] md:text-[16px] md:leading-6 md:text-black dark:text-slate-300 md:dark:text-white">
            {item.label}
          </span>
          <div className="mt-2 flex h-12 items-center gap-2.5 rounded-[15px] border border-[#d9d9d9] px-3.5 md:h-[55px] dark:border-white/10 dark:bg-[#1e293b]">
            <KeyRound className="h-6 w-6 shrink-0 text-[#200e32] max-md:h-5 max-md:w-5 dark:text-slate-400" />
            <input
              type={item.show ? 'text' : 'password'}
              value={item.val}
              onChange={(e) => item.set(e.target.value)}
              placeholder={item.ph}
              className="w-full bg-transparent text-[14px] outline-none placeholder:text-[#595959] md:text-[16px] md:font-medium dark:placeholder:text-slate-400"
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
      <p className={`md:pt-2.5 ${FOOTNOTE}`}>
        Use at least 8 characters, including letters and numbers.
      </p>
      {pwdError && (
        <p role="alert" className="text-xs font-semibold text-[#e11d48]">
          {pwdError}
        </p>
      )}
      <div className="flex items-center gap-6 md:pt-2.5">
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
          className={PRIMARY_BUTTON}
        >
          Update password
        </button>
        <button
          type="button"
          onClick={() => setSettingsSection('help')}
          className="text-[14px] leading-6 text-[#5f03ff] max-md:hidden dark:text-[#b794ff] cursor-pointer"
        >
          Forgot your password?
        </button>
      </div>
    </>
  );
}

/** This browser and every other signed-in device. */
export function SessionRows({
  panel,
  onMore,
  moreOpen,
}: {
  panel: SettingsPanelState;
  /** On the web this browser's row opens recovery codes and security emails. */
  onMore?: () => void;
  moreOpen?: boolean;
}) {
  const {
    dispatch,
    authSession,
    showSaved,
    ctrl,
  } = panel;
  const signedIn = isTokenValid(authSession.accessToken);
  const renew = async () => {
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
  };

  return (
    <>
      <NavRow
        icon={Monitor}
        title="This browser"
        subtitle={
          signedIn
            ? 'Current session · Active now'
            : 'Your sign-in has expired. Tap to renew it.'
        }
        expanded={onMore ? moreOpen : undefined}
        onClick={() => (onMore && signedIn ? onMore() : void renew())}
      />
      {moreOpen && <SecurityExtrasPanel twoFactorEnabled={Boolean(panel.toggles.twoFactor)} />}
      {(ctrl.sessions as Array<{ id: string; device_name?: string; ip_address?: string; last_active_at?: string }>).map(
        (sess) => (
          <NavRow
            key={sess.id}
            icon={/iphone|ipad|android|mobile/i.test(sess.device_name ?? '') ? Smartphone : Monitor}
            title={sess.device_name || 'Device session'}
            subtitle={[sess.ip_address, formatTimeAgo(sess.last_active_at), 'Tap to sign out'].filter(Boolean).join(' · ')}
            onClick={async () => {
              await ctrl.revokeSession(sess.id);
              showSaved('Session revoked');
            }}
          />
        )
      )}
    </>
  );
}

export function PasswordSection({ panel }: { panel: SettingsPanelState }) {
  const { setSettingsSection, showSaved, toggles, toggleSetting, ctrl } = panel;
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="[--row:104px] [--nav-top:0px] [--nav-bottom:0px]">
      <SettingsHead title="Password &amp; Security" text="Keep your account safe and control where you’re logged in." />

      <div className="mt-[31px] grid grid-cols-1 gap-10 lg:grid-cols-[430fr_528fr] xl:gap-x-[122px]">
        <div className="space-y-[17px]">
          <h2 className={`mb-6 ${GROUP_TITLE}`}>Change password</h2>
          <ChangePasswordForm panel={panel} />
        </div>
        <div>
          <h2 className={`mb-0.5 ${GROUP_TITLE}`}>Extra protection</h2>
          <div className="md:[&>*]:pt-[5px]">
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
          </div>
          <p className="mt-[27px] text-[16px] leading-6 font-medium text-black dark:text-white">Recovery options</p>
          <p className="mt-2 text-[14px] leading-6 text-[#595959] dark:text-slate-400">
            Keep your email and phone number up to date.
          </p>
          <button type="button" onClick={() => setSettingsSection('personal-info')} className={`mt-6 ${SECONDARY_BUTTON}`}>
            Review details
          </button>
        </div>
      </div>

      <div className="mt-10 border-t border-[#d9d9d9] pt-[31px] dark:border-white/15">
        <h2 className={GROUP_TITLE}>Where you’re logged in</h2>
        <p className="mt-2 mb-5 text-[14px] leading-6 text-[#595959] dark:text-slate-400">
          Review devices with access to your account.
        </p>
        <SessionRows panel={panel} onMore={() => setMoreOpen((o) => !o)} moreOpen={moreOpen} />
        {ctrl.sessions.length > 1 && (
          <NavRow
            title="Sign out other devices"
            danger
            onClick={async () => {
              await ctrl.revokeAllOtherSessions();
              showSaved('Signed out all other sessions');
            }}
          />
        )}
      </div>
    </div>
  );
}
