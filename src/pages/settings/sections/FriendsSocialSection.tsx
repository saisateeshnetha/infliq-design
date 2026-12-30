/**
 * @module pages/settings/sections/FriendsSocialSection.tsx
 * Private account, tags, close friends and blocked accounts.
 */
import defaultAvatar from '@/assets/default-avatar.svg';
import { CloseFriendsPanel, LimitedAccountsPanel } from '@/pages/settings/components/SocialListsPanel';
import { ToggleRow, NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const TAG_LABELS: Record<string, string> = {
  everyone: 'Everyone',
  followers: 'Followers',
  none: 'No one',
};

export function FriendsSocialSection({ panel }: { panel: SettingsPanelState }) {
  const {
    ctrl,
    friendsSubModal,
    setFriendsSubModal,
    closeFriendsCount,
    showSaved,
    toggles,
    toggleSetting,
    followingList,
    onOpenProfile,
  } = panel;

  return (
    <div className="space-y-4">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Friends &amp; Social
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Decide who can see your activity and connect with you.
        </p>
      </div>
      <h2 className="pt-1 text-[16px] font-bold text-black dark:text-white">
        Privacy and visibility
      </h2>
      <ToggleRow
        title="Private account"
        subtitle="Only approved followers can see your posts and stories."
        checked={toggles.privateAccount}
        onChange={() => toggleSetting('privateAccount')}
      />
      <ToggleRow
        title="Show activity status"
        subtitle="People you follow can see when you’re active."
        checked={toggles.showActivityStatus}
        onChange={() => toggleSetting('showActivityStatus')}
      />
      <ToggleRow
        title="Connect contacts"
        subtitle="Find people you know by syncing your contacts."
        checked={toggles.connectContacts}
        onChange={() => toggleSetting('connectContacts')}
      />

      <h2 className="pt-4 text-[16px] font-bold text-black dark:text-white">
        How people interact with you
      </h2>
      <div>
        <NavRow
          title="Tags and mentions"
          subtitle={`Currently: ${TAG_LABELS[ctrl.whoCanTag] ?? ctrl.whoCanTag}`}
          expanded={friendsSubModal === 'tags'}
          onClick={() => setFriendsSubModal((m) => (m === 'tags' ? null : 'tags'))}
        />
        {friendsSubModal === 'tags' && (
          <div className="my-2 flex flex-wrap gap-2 rounded-[12px] bg-[#f7f7fa] p-3.5 dark:bg-[#111827]">
            {(['everyone', 'followers', 'none'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={async () => {
                  if (await ctrl.saveWhoCanTag(opt)) showSaved(`Tags & mentions set to ${TAG_LABELS[opt]}`);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  ctrl.whoCanTag === opt
                    ? 'bg-[#5f03ff] text-white'
                    : 'bg-white text-black border border-black/10 dark:bg-[#141226] dark:text-white dark:border-white/15'
                }`}
              >
                {TAG_LABELS[opt]}
              </button>
            ))}
          </div>
        )}
        <NavRow
          title="Close friends"
          subtitle={`${closeFriendsCount} selected`}
          expanded={friendsSubModal === 'close-friends'}
          onClick={() => setFriendsSubModal((m) => (m === 'close-friends' ? null : 'close-friends'))}
        />
        {friendsSubModal === 'close-friends' && (
          <CloseFriendsPanel
            following={followingList.map((f) => ({
              id: f.id,
              name: f.name,
              username: f.handle.replace(/^@/, ''),
              avatar: f.avatar || defaultAvatar,
              verified: Boolean(f.verified),
            }))}
            onOpenProfile={onOpenProfile}
          />
        )}
        <NavRow
          title="Blocked, restricted and muted accounts"
          subtitle="Review and undo limits you have set on accounts"
          expanded={friendsSubModal === 'blocked'}
          onClick={() => setFriendsSubModal((m) => (m === 'blocked' ? null : 'blocked'))}
        />
        {friendsSubModal === 'blocked' && <LimitedAccountsPanel onOpenProfile={onOpenProfile} />}
      </div>
      <p className="text-[12px] text-[#737373] dark:text-slate-400">
        You&apos;re in control. These preferences can be changed at any time.
      </p>
    </div>
  );
}
