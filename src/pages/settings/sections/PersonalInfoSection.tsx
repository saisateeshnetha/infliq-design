/**
 * @module pages/settings/sections/PersonalInfoSection.tsx
 * Personal information: photo, name, username, contact details and bio.
 */
import { PhoneFooter, PhoneHead, PRIMARY_BUTTON, SECONDARY_BUTTON, SettingsHead } from '@/pages/settings/components/SettingsRows';
import toast from 'react-hot-toast';
import { errorMessage } from '@/utils/apiShapes';
import { CountryCode } from '@/components/common/CountryCode';
import { Mail, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { personalProfileSchema, profilePhotoError, validateWithSchema } from '@/schemas/validationSchemas';
import { uploadFileToS3 } from '@/services/s3UploadService';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const LABEL =
  'text-[16px] leading-6 font-medium text-black dark:text-white max-md:text-[12px] max-md:leading-4 max-md:text-[#595959] max-md:dark:text-slate-400';

export function PersonalInfoSection({ panel }: { panel: SettingsPanelState }) {
  const {
    debouncedUsername,
    showUsernameStatus,
    isUsernameAvailable,
    isUsernameUnavailable,
    personalError,
    setPersonalError,
    uploadingAvatar,
    setUploadingAvatar,
    avatarInputRef,
    personalForm,
    setPersonalForm,
    userProfile,
    showSaved,
    usernameCheck,
    isCheckingUsername,
    ctrl,
  } = panel;

  return (
    <div className="space-y-6 md:space-y-8">
      <SettingsHead
        title="Personal Information"
        text="Manage your profile and keep your personal details up to date."
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d9d9d9] pb-9 max-md:border-0 max-md:pb-0 dark:border-white/15">
        <div className="flex items-center gap-4 md:gap-6">
          <img
            src={userProfile.avatar || defaultAvatar}
            alt={userProfile.name || userProfile.username || 'Profile'}
            className="h-16 w-16 md:h-[75px] md:w-[75px] shrink-0 rounded-full object-cover bg-[#f2eefd]"
          />
          <div className="md:-mt-[5px] md:self-start">
            <p className="text-[16px] leading-6 font-medium text-black max-md:hidden dark:text-white">Profile photo</p>
            <p className="text-[18px] leading-6 font-bold text-black md:hidden dark:text-white">{userProfile.name}</p>
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              className="mt-1 text-[14px] leading-6 font-medium text-[#5f03ff] disabled:opacity-50 md:hidden dark:text-[#b794ff] cursor-pointer"
            >
              {uploadingAvatar ? 'Uploading...' : 'Change profile photo'}
            </button>
            <p className="mt-1.5 text-[14px] leading-6 text-[#595959] max-md:hidden dark:text-slate-400">
              JPG or PNG. Maximum size 5 MB.
            </p>
          </div>
        </div>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const problem = profilePhotoError(file);
            if (problem) {
              toast.error(problem);
              e.target.value = '';
              return;
            }
            setUploadingAvatar(true);
            try {
              const uploaded = await uploadFileToS3(file);
              await ctrl.updateAvatar(uploaded.publicUrl);
              showSaved('Profile photo updated');
            } catch (error) {
              toast.error(errorMessage(error, 'Could not upload profile photo'));
            } finally {
              setUploadingAvatar(false);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          disabled={uploadingAvatar}
          onClick={() => avatarInputRef.current?.click()}
          className={`${SECONDARY_BUTTON} max-md:hidden`}
        >
          {uploadingAvatar ? 'Uploading...' : 'Change photo'}
        </button>
      </div>

      <PhoneHead title="Your account details" text="Keep your information up to date so we can keep your account secure." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 md:mb-6 md:gap-y-6">
        {(
          [
            { label: 'Name', phoneLabel: 'Full name', key: 'name', placeholder: 'Enter your full name' },
            { label: 'Username', key: 'username', placeholder: 'Choose a username' },
            { label: 'Email', phoneLabel: 'Email address', key: 'email', placeholder: 'Enter your email address', icon: Mail },
            { label: 'Phone', phoneLabel: 'Phone number', key: 'phone', placeholder: '10-digit mobile number' },
            { label: 'Location', key: 'location', placeholder: 'Add your city and country' },
          ] as Array<{
            label: string;
            phoneLabel?: string;
            key: keyof typeof personalForm;
            placeholder: string;
            icon?: typeof Mail;
          }>
        ).map((field) => {
          const isUsernameField = field.key === 'username';
          const borderClass =
            isUsernameField && isUsernameUnavailable
              ? 'border-rose-500'
              : isUsernameField && showUsernameStatus && !isCheckingUsername && isUsernameAvailable
                ? 'border-emerald-500'
                : 'border-[#d9d9d9] dark:border-white/15';
          return (
            <div key={field.key} className="min-w-0">
              <label className="block min-w-0">
                <span className={LABEL}>
                  <span className="max-md:hidden">{field.label}</span>
                  <span className="md:hidden">{field.phoneLabel ?? field.label}</span>
                </span>
                <div
                  className={`mt-2 flex h-[55px] items-center gap-3 rounded-[15px] border px-4 max-md:mt-1.5 max-md:h-12 max-md:px-3.5 dark:bg-[#1e293b] ${borderClass}`}
                >
                  {field.icon && (
                    <field.icon className="h-6 w-6 shrink-0 max-md:hidden text-[#475467] dark:text-slate-400" />
                  )}
                  {field.key === 'phone' && <CountryCode value={personalForm.phone} phoneOnly />}
                  <input
                    type="text"
                    value={personalForm[field.key]}
                    onChange={(e) =>
                      setPersonalForm((p) => ({ ...p, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholder}
                    className="min-w-0 w-full bg-transparent text-[16px] text-black outline-none placeholder:text-[#595959] max-md:text-[14px] dark:text-white dark:placeholder:text-slate-400"
                  />
                  {isUsernameField &&
                    showUsernameStatus &&
                    (isCheckingUsername ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />
                    ) : usernameCheck ? (
                      isUsernameAvailable ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                      )
                    ) : null)}
                </div>
              </label>
              {isUsernameField && showUsernameStatus && !isCheckingUsername && usernameCheck && (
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
                    {Array.isArray(usernameCheck.suggestions) &&
                      usernameCheck.suggestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Try:
                          </span>
                          {usernameCheck.suggestions.slice(0, 4).map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() =>
                                setPersonalForm((p) => ({ ...p, username: suggestion }))
                              }
                              className="rounded-full bg-[#f2eefd] px-2.5 py-0.5 text-[11px] font-semibold text-[#5f03ff] transition hover:bg-[#e5ddfb] dark:bg-[#5f03ff]/20 dark:text-[#b794ff] cursor-pointer"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>

      <label className="block">
        <div className="flex justify-between">
          <span className={`${LABEL} md:text-[14px]`}>Bio</span>
          <span className="text-[12px] leading-6 text-[#595959] max-md:leading-4 dark:text-slate-400">
            {personalForm.bio.length}/120
          </span>
        </div>
        <textarea
          rows={4}
          maxLength={120}
          value={personalForm.bio}
          onChange={(e) => setPersonalForm((p) => ({ ...p, bio: e.target.value }))}
          placeholder="Tell people a little about yourself..."
          className="mt-1.5 block w-full rounded-[15px] border border-[#d9d9d9] bg-transparent p-3.5 text-[14px] text-black outline-none placeholder:text-[#595959] md:mt-2 md:h-[120px] md:text-[16px] md:leading-6 dark:placeholder:text-slate-400 dark:border-white/15 dark:bg-[#1e293b] dark:text-white"
        />
      </label>

      {personalError && (
        <p role="alert" className="text-xs font-semibold text-[#e11d48]">
          {personalError}
        </p>
      )}

      <div className="flex justify-end gap-4 border-t border-[#d9d9d9] pt-6 max-md:flex-col-reverse max-md:border-0 max-md:pt-0 dark:border-white/15">
        <button
          type="button"
          onClick={() => {
            setPersonalError('');
            setPersonalForm({
              name: userProfile.name || '',
              username: (userProfile.username || '').replace(/^@/, ''),
              email: userProfile.email || '',
              phone: userProfile.phone || '',
              location: userProfile.location || '',
              bio: userProfile.bio || '',
            });
          }}
          className={`${SECONDARY_BUTTON} max-md:h-11 max-md:border-0 max-md:dark:bg-transparent`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={async () => {
            const check = validateWithSchema(personalProfileSchema, personalForm);
            if (!check.success) {
              setPersonalError(check.error);
              return;
            }
            if (userProfile.email && !personalForm.email.trim()) {
              setPersonalError('Email is required.');
              return;
            }
            if (isUsernameUnavailable) {
              setPersonalError('Please choose an available username before saving.');
              return;
            }
            setPersonalError('');
            if (await ctrl.savePersonalInfo()) showSaved('Personal information updated');
          }}
          className={PRIMARY_BUTTON}
        >
          Save changes
        </button>
      </div>
      <div className="md:hidden">
        <PhoneFooter>Your email and phone number are never shown on your profile.</PhoneFooter>
      </div>
    </div>
  );
}
