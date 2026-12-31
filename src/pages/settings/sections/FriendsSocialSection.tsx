/**
 * @module pages/settings/sections/FriendsSocialSection.tsx
 * Private account, tags, close friends and blocked accounts.
 */
import { CloseFriendsPanel, LimitedAccountsPanel } from '@/pages/settings/components/SocialListsPanel';
import { ChoiceChips, FOOTNOTE, GROUP_TITLE, NavRow, SettingsHead, ToggleRow } from '@/pages/settings/components/SettingsRows';
import { AUDIENCE, toPersonRow } from '@/pages/settings/settingsContent';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function FriendsSocialSection({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, friendsSubModal, setFriendsSubModal, showSaved, toggles, toggleSetting, followingList, onOpenProfile } =
    panel;
  const row = (part: NonNullable<typeof friendsSubModal>) => ({
    expanded: friendsSubModal === part,
    onClick: () => setFriendsSubModal((m) => (m === part ? null : part)),
  });

  return (
    <div className="[--row:104px] [--nav-top:16px] [--nav-bottom:12px]">
      <SettingsHead title="Friends &amp; Social" text="Decide who can see your activity and connect with you." />
      <h2 className={`mt-[31px] ${GROUP_TITLE}`}>Privacy and visibility</h2>
      <div className="md:[&>*]:pt-2">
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
      </div>

      <h2 className={`mt-[41px] mb-1 ${GROUP_TITLE}`}>How people interact with you</h2>
      <NavRow title="Tags and mentions" subtitle={AUDIENCE[ctrl.whoCanTag] ?? ctrl.whoCanTag} {...row('tags')} />
      {friendsSubModal === 'tags' && (
        <ChoiceChips
          options={AUDIENCE}
          value={ctrl.whoCanTag}
          onPick={async (v) => {
            if (await ctrl.saveWhoCanTag(v)) showSaved(`Tags & mentions set to ${AUDIENCE[v]}`);
          }}
        />
      )}
      <NavRow title="Close friends" subtitle="Choose who sees posts shared with close friends" {...row('close-friends')} />
      {friendsSubModal === 'close-friends' && (
        <CloseFriendsPanel following={followingList.map(toPersonRow)} onOpenProfile={onOpenProfile} />
      )}
      <NavRow
        title="Blocked and restricted accounts"
        subtitle="Review the accounts you’ve blocked or restricted"
        {...row('blocked')}
      />
      {friendsSubModal === 'blocked' && <LimitedAccountsPanel onOpenProfile={onOpenProfile} />}
      <p className={`mt-6 ${FOOTNOTE}`}>You’re in control. These preferences can be changed at any time.</p>
    </div>
  );
}
