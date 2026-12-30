/**
 * @module pages/settings/SettingsPanels.tsx
 * Shows the settings page that is open.
 */
import { PersonalInfoSection } from './sections/PersonalInfoSection';
import { PasswordSection } from './sections/PasswordSection';
import { NotificationsSection } from './sections/NotificationsSection';
import { FriendsSocialSection } from './sections/FriendsSocialSection';
import { FollowingListSection } from './sections/FollowingListSection';
import { FaqSection } from './sections/FaqSection';
import { HelpSection } from './sections/HelpSection';
import { AboutSection } from './sections/AboutSection';
import { VerifiedSection } from './sections/VerifiedSection';
import { ToolsSection } from './sections/ToolsSection';
import { LanguageSection } from './sections/LanguageSection';
import { AccessibilitySection } from './sections/AccessibilitySection';
import { TermsSection } from './sections/TermsSection';
import { PrivacySection } from './sections/PrivacySection';
import { SecurityExtrasPanel } from './components/SecurityExtrasPanel';
import { useSettingsPanelState, type SettingsPanelsProps } from './useSettingsPanelState';

export function SettingsPanels(props: SettingsPanelsProps) {
  const panel = useSettingsPanelState(props);
  const { settingsSection, savedNotice } = panel;

  return (
    <div className="max-w-[1080px] space-y-6">
      {savedNotice && (
        <div className="rounded-[12px] bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          {savedNotice}
        </div>
      )}

      {settingsSection === 'personal-info' && <PersonalInfoSection panel={panel} />}
      {settingsSection === 'password-security' && <PasswordSection panel={panel} />}
      {settingsSection === 'password-security' && (
        <SecurityExtrasPanel twoFactorEnabled={Boolean(props.ctrl.toggles.twoFactor)} />
      )}
      {settingsSection === 'notifications-pref' && <NotificationsSection panel={panel} />}
      {settingsSection === 'friends-social' && <FriendsSocialSection panel={panel} />}
      {settingsSection === 'following-list' && <FollowingListSection panel={panel} />}
      {settingsSection === 'faq' && <FaqSection panel={panel} />}
      {settingsSection === 'help' && <HelpSection panel={panel} />}
      {settingsSection === 'about' && <AboutSection panel={panel} />}
      {settingsSection === 'verified' && <VerifiedSection panel={panel} />}
      {settingsSection === 'tools' && <ToolsSection panel={panel} />}
      {settingsSection === 'language' && <LanguageSection panel={panel} />}
      {settingsSection === 'accessibility' && <AccessibilitySection panel={panel} />}
      {settingsSection === 'terms' && <TermsSection />}
      {settingsSection === 'privacy' && <PrivacySection />}
    </div>
  );
}
