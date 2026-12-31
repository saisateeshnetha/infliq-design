/**
 * @module pages/settings/sections/NotificationsSection.tsx
 * Notification preferences.
 */
import { registerBrowserPushSubscription } from '@/services/notificationsService';
import { FOOTNOTE, GROUP_TITLE, SettingsHead, ToggleRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function NotificationsSection({ panel }: { panel: SettingsPanelState }) {
  const { toggles, toggleSetting } = panel;
  const row = (key: string, title: string, subtitle: string) => (
    <ToggleRow title={title} subtitle={subtitle} checked={Boolean(toggles[key])} onChange={() => toggleSetting(key)} />
  );

  return (
    <div>
      <SettingsHead title="Notification Preferences" text="Choose what you hear about and how we reach you." />
      <div className="[--row:105px] md:[&>*]:pt-[13px]">
        <ToggleRow
          title="Pause all notifications"
          subtitle="Temporarily stop push notifications. Your other settings stay the same."
          checked={toggles.pauseAllNotifs}
          onChange={() => {
            toggleSetting('pauseAllNotifs');
            if (toggles.pauseAllNotifs) void registerBrowserPushSubscription();
          }}
        />
      </div>
      <h2 className={`mt-[29px] mb-1.5 ${GROUP_TITLE}`}>Push notifications</h2>
      {row('pushLikesComments', 'Likes and comments', 'Activity on your posts, replies and mentions.')}
      {row('pushMessagesCalls', 'Messages and calls', 'Direct messages, requests and incoming calls.')}
      {row('pushFollowers', 'Followers and follow requests', 'New followers and requests to connect.')}
      {row('pushLiveVideo', 'Live and video', 'Live broadcasts and new videos from people you follow.')}
      {row('pushRecommendations', 'Recommendations', 'Suggested accounts, posts and community highlights.')}
      <div className="max-md:pt-3.5 [--row:120px] md:[&>*]:pt-[26px]">
        {row('emailNotifications', 'Email notifications', 'Account updates, security notices and product news.')}
      </div>
      <p className={`mt-6 ${FOOTNOTE}`}>
        Your preferences save automatically. Security emails are always enabled.
      </p>
    </div>
  );
}
