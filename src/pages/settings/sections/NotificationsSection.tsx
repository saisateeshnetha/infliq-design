/**
 * @module pages/settings/sections/NotificationsSection.tsx
 * Notification preferences.
 */
import { registerBrowserPushSubscription } from '@/services/notificationsService';
import { ToggleRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function NotificationsSection({ panel }: { panel: SettingsPanelState }) {
  const {
    sendTestPush,
    sendingTestPush,
    showSaved,
    toggles,
    toggleSetting,
  } = panel;

  return (
    <div className="space-y-3">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Notification Preferences
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Choose what you hear about and how we reach you.
        </p>
      </div>
      <ToggleRow
        title="Pause all notifications"
        subtitle="Temporarily stop push notifications. Your other settings stay the same."
        checked={toggles.pauseAllNotifs}
        onChange={() => {
          toggleSetting('pauseAllNotifs');
          if (toggles.pauseAllNotifs) void registerBrowserPushSubscription();
        }}
      />
      <h2 className="pt-4 text-[16px] font-bold text-black dark:text-white">
        Push notifications
      </h2>
      <ToggleRow
        title="Likes and comments"
        subtitle="Activity on your posts, replies and mentions."
        checked={toggles.pushLikesComments}
        onChange={() => toggleSetting('pushLikesComments')}
      />
      <ToggleRow
        title="Messages and calls"
        subtitle="Direct messages, requests and incoming calls."
        checked={toggles.pushMessagesCalls}
        onChange={() => toggleSetting('pushMessagesCalls')}
      />
      <ToggleRow
        title="Followers and follow requests"
        subtitle="New followers and requests to connect."
        checked={toggles.pushFollowers}
        onChange={() => toggleSetting('pushFollowers')}
      />
      <ToggleRow
        title="Live and video"
        subtitle="Live broadcasts and new videos from people you follow."
        checked={toggles.pushLiveVideo}
        onChange={() => toggleSetting('pushLiveVideo')}
      />
      <ToggleRow
        title="Recommendations"
        subtitle="Suggested accounts, posts and community highlights."
        checked={toggles.pushRecommendations}
        onChange={() => toggleSetting('pushRecommendations')}
      />
      <ToggleRow
        title="Email notifications"
        subtitle="Account updates, security notices and product news."
        checked={toggles.emailNotifications}
        onChange={() => toggleSetting('emailNotifications')}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-[12px] text-[#737373] dark:text-slate-400">
          Your preferences save automatically. Security emails are always enabled.
        </p>
        <button
          type="button"
          disabled={sendingTestPush}
          onClick={async () => {
            await registerBrowserPushSubscription();
            try {
              await sendTestPush().unwrap();
              showSaved('Test push notification sent');
            } catch {
              showSaved('Enable browser notification permission first');
            }
          }}
          className="rounded-full border border-[#5f03ff]/30 bg-[#f2eefd] px-4 py-1.5 text-xs font-semibold text-[#5f03ff] transition hover:bg-[#e5dcff] disabled:opacity-50 dark:bg-[#5f03ff]/20 dark:text-[#b794ff] dark:hover:bg-[#5f03ff]/30 cursor-pointer"
        >
          {sendingTestPush ? 'Sending...' : 'Send test push'}
        </button>
      </div>
    </div>
  );
}
