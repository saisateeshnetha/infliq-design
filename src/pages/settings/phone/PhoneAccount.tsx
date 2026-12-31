/**
 * @module pages/settings/phone/PhoneAccount.tsx
 * Phone layout of Password & Security, Notification Preferences and Language.
 */
import { useState } from 'react';
import { Check, KeyRound, Languages, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { registerBrowserPushSubscription } from '@/services/notificationsService';
import { ChangePasswordForm, SessionRows } from '@/pages/settings/sections/PasswordSection';
import { RecoveryCodes, SecurityEmails } from '@/pages/settings/components/SecurityExtrasPanel';
import {
  InfoCard,
  NavRow,
  PhoneGroup,
  PhonePage,
  ROW,
  ROW_TEXT,
  ROW_TITLE,
  RowChevron,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
  ToggleRow,
} from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function PhonePassword({ panel }: { panel: SettingsPanelState }) {
  const { toggles, toggleSetting, ctrl, showSaved } = panel;
  const [open, setOpen] = useState<'password' | 'two-factor' | null>(null);
  const twoFactor = Boolean(toggles.twoFactor);

  return (
    <PhonePage
      title="Keep your account safe"
      text="Manage how you sign in and where your account is being used."
      note="Never share your password or verification codes."
    >
      <InfoCard
        icon={twoFactor ? ShieldCheck : ShieldAlert}
        title={twoFactor ? 'Your account is protected' : 'Add extra protection'}
        text={
          twoFactor
            ? "Two-factor authentication is on. You're all set."
            : 'Two-factor authentication is off.'
        }
      />
      <PhoneGroup title="Login & recovery" first>
        <NavRow
          icon={KeyRound}
          title="Change password"
          subtitle="Choose a new password"
          expanded={open === 'password'}
          onClick={() => setOpen((o) => (o === 'password' ? null : 'password'))}
        />
        {open === 'password' && (
          <div className="space-y-4 pb-3">
            <ChangePasswordForm panel={panel} />
          </div>
        )}
        <NavRow
          icon={ShieldCheck}
          title="Two-factor authentication"
          subtitle="A second step when you log in"
          value={twoFactor ? 'On' : 'Off'}
          expanded={open === 'two-factor'}
          onClick={() => setOpen((o) => (o === 'two-factor' ? null : 'two-factor'))}
        />
        {open === 'two-factor' && (
          <ToggleRow
            title="Ask for a code when I log in"
            checked={twoFactor}
            onChange={() => toggleSetting('twoFactor')}
          />
        )}
        <RecoveryCodes twoFactorEnabled={twoFactor} phone />
      </PhoneGroup>
      <PhoneGroup title="Where you're logged in">
        <SessionRows panel={panel} />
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
      </PhoneGroup>
      <PhoneGroup title="Security alerts">
        <ToggleRow
          title="Unrecognized login alerts"
          subtitle="Get notified about new devices"
          checked={toggles.loginAlerts}
          onChange={() => toggleSetting('loginAlerts')}
        />
        <SecurityEmails phone />
      </PhoneGroup>
    </PhonePage>
  );
}

export function PhoneNotifications({ panel }: { panel: SettingsPanelState }) {
  const { toggles, toggleSetting } = panel;
  const row = (key: string, title: string, subtitle?: string) => (
    <ToggleRow title={title} subtitle={subtitle} checked={Boolean(toggles[key])} onChange={() => toggleSetting(key)} />
  );

  return (
    <PhonePage
      title="Stay in the loop"
      text="Choose what reaches you and when. Make a little room for what matters."
      note="Changes are saved automatically"
    >
      <ToggleRow
        title="Pause all notifications"
        subtitle="Temporarily silence push notifications"
        checked={toggles.pauseAllNotifs}
        onChange={() => {
          toggleSetting('pauseAllNotifs');
          if (toggles.pauseAllNotifs) void registerBrowserPushSubscription();
        }}
      />
      <PhoneGroup title="Activity & conversations">
        {row('pushLikesComments', 'Likes, comments & mentions', 'Activity on your posts, replies and tags')}
        {row('pushMessagesCalls', 'Messages', 'Direct messages, message requests and calls')}
        {row('pushFollowers', 'Friends & followers', 'Friend requests and new followers')}
        {row('pushRecommendations', 'Community updates', 'Recommendations and announcements')}
      </PhoneGroup>
      <PhoneGroup title="Delivery preferences">
        {row('emailNotifications', 'Email notifications')}
      </PhoneGroup>
    </PhonePage>
  );
}

export function PhoneLanguage({ panel }: { panel: SettingsPanelState }) {
  const { langSearch, setLangSearch, filteredLanguages, languages, selectedLanguage, setSelectedLanguage, showSaved, t } =
    panel;
  const current = languages.find((l) => l.id === selectedLanguage);
  const others = filteredLanguages.filter((l) => l.id !== selectedLanguage);

  return (
    <PhonePage
      title="Speak your language"
      text="Choose the language you feel most at home in."
      note="Language changes apply across the app."
    >
      <label className={SEARCH_BOX}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={langSearch}
          onChange={(e) => setLangSearch(e.target.value)}
          placeholder={t('settings.searchLanguages', 'Search languages')}
          className={SEARCH_INPUT}
        />
      </label>
      {current && (
        <PhoneGroup title="Current language" first>
          <div className={ROW}>
            <span>
              <span className={`${ROW_TITLE} text-black dark:text-white`}>{current.primary}</span>
              <span className={ROW_TEXT}>{current.secondary}</span>
            </span>
            <Check aria-label="Selected" className="h-5 w-5 shrink-0 text-[#5f03ff] dark:text-[#b794ff]" />
          </div>
        </PhoneGroup>
      )}
      <PhoneGroup title="All languages">
        {others.map((lang) => (
          <button
            key={lang.id}
            type="button"
            onClick={async () => {
              if (await setSelectedLanguage(lang.id)) showSaved(`Language changed to ${lang.primary}`);
            }}
            className={`${ROW} cursor-pointer`}
          >
            <span className="min-w-0 flex-1">
              <span className={`${ROW_TITLE} text-black dark:text-white`}>{lang.primary}</span>
              <span className={ROW_TEXT}>{lang.secondary}</span>
            </span>
            <RowChevron />
          </button>
        ))}
        {others.length === 0 && <p className={ROW_TEXT}>No languages found.</p>}
      </PhoneGroup>
      <InfoCard
        icon={Languages}
        title="Your content stays yours"
        text="Changing your app language won't change the language of the posts you share."
      />
    </PhonePage>
  );
}
