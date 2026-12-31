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
import { PHONE_PAGES } from './phone';
import { useIsPhone } from '@/hooks/useIsPhone';
import { useSettingsPanelState, type SettingsPanelsProps } from './useSettingsPanelState';

export function SettingsPanels(props: SettingsPanelsProps) {
  const panel = useSettingsPanelState(props);
  const { settingsSection } = panel;
  const isPhone = useIsPhone();
  const PhoneSection = isPhone ? PHONE_PAGES[settingsSection] : undefined;

  return (
    <div className="max-w-[1080px]">
      {PhoneSection ? (
        <PhoneSection panel={panel} />
      ) : (
        <>
          {settingsSection === 'personal-info' && <PersonalInfoSection panel={panel} />}
          {settingsSection === 'password-security' && <PasswordSection panel={panel} />}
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
        </>
      )}
    </div>
  );
}
