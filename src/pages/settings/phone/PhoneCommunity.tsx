/**
 * @module pages/settings/phone/PhoneCommunity.tsx
 * Phone layout of Friends & Social and FAQ.
 */
import { useState } from 'react';
import { ChevronUp, Heart, Search, UserPlus, Users } from 'lucide-react';
import { useGetRestrictedUsersQuery } from '@/services/api';
import { asList } from '@/utils/apiShapes';
import { ListStatus, PANEL_CLASS, PersonRow, SMALL_BTN } from '@/components/common/ui';
import { CloseFriendsPanel, LimitedAccountsPanel } from '@/pages/settings/components/SocialListsPanel';
import {
  ChoiceChips,
  NavRow,
  PhoneGroup,
  PhonePage,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
  ToggleRow,
} from '@/pages/settings/components/SettingsRows';
import { AUDIENCE, toPersonRow } from '@/pages/settings/settingsContent';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

type Part = 'friends' | 'requests' | 'close' | 'message' | 'tags' | 'blocked' | 'restricted';

export function PhoneFriends({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, closeFriendsCount, showSaved, toggles, toggleSetting, followingList, onOpenProfile } = panel;
  const [open, setOpen] = useState<Part | null>(null);
  const restricted = asList(useGetRestrictedUsersQuery().data?.restricted).length;
  const followerIds = new Set(ctrl.followersList.map((f) => f.id));
  const friends = followingList.filter((f) => f.following && followerIds.has(f.id));
  const requests = ctrl.outgoingRequestsList;
  const row = (part: Part) => ({
    expanded: open === part,
    onClick: () => setOpen((cur) => (cur === part ? null : part)),
  });

  return (
    <PhonePage
      title="Your people, your space"
      text="Find friends and choose how others can connect with you."
      note="You're in control of who you connect with."
    >
      <PhoneGroup title="Your connections" first>
        <NavRow
          icon={Users}
          title="Friends"
          subtitle="People you've connected with"
          value={friends.length}
          {...row('friends')}
        />
        {open === 'friends' && (
          <div className={PANEL_CLASS}>
            <ListStatus
              loading={false}
              error={false}
              empty={friends.length === 0}
              emptyText="People you follow who follow you back appear here."
            />
            {friends.map((f) => (
              <PersonRow key={f.id} person={toPersonRow(f)} onOpen={onOpenProfile} />
            ))}
          </div>
        )}
        <NavRow
          icon={UserPlus}
          title="Friend requests"
          subtitle="Review pending requests"
          value={requests.length || ''}
          {...row('requests')}
        />
        {open === 'requests' && (
          <div className={PANEL_CLASS}>
            <ListStatus loading={false} error={false} empty={requests.length === 0} emptyText="No pending requests." />
            {requests.map((r) => (
              <PersonRow key={r.id} person={toPersonRow(r)} onOpen={onOpenProfile}>
                <button type="button" onClick={() => void ctrl.cancelFollowRequest(r.id)} className={SMALL_BTN}>
                  Cancel
                </button>
              </PersonRow>
            ))}
          </div>
        )}
        <NavRow
          icon={Heart}
          title="Close friends"
          subtitle="Your smaller circle"
          value={closeFriendsCount}
          {...row('close')}
        />
        {open === 'close' && (
          <CloseFriendsPanel following={followingList.map(toPersonRow)} onOpenProfile={onOpenProfile} />
        )}
      </PhoneGroup>
      <PhoneGroup title="How people find you">
        <ToggleRow
          title="Sync contacts"
          subtitle="Find people you already know"
          checked={toggles.connectContacts}
          onChange={() => toggleSetting('connectContacts')}
        />
        <ToggleRow
          title="Private account"
          subtitle="Approve who can follow you"
          checked={toggles.privateAccount}
          onChange={() => toggleSetting('privateAccount')}
        />
        <NavRow title="Who can tag you" value={AUDIENCE[ctrl.whoCanTag] ?? ctrl.whoCanTag} {...row('tags')} />
        {open === 'tags' && (
          <ChoiceChips
            options={AUDIENCE}
            value={ctrl.whoCanTag}
            onPick={async (v) => {
              if (await ctrl.saveWhoCanTag(v)) showSaved(`Tags & mentions set to ${AUDIENCE[v]}`);
            }}
          />
        )}
        <NavRow
          title="Who can message you"
          value={AUDIENCE[ctrl.whoCanMessage] ?? ctrl.whoCanMessage}
          {...row('message')}
        />
        {open === 'message' && (
          <ChoiceChips
            options={AUDIENCE}
            value={ctrl.whoCanMessage}
            onPick={async (v) => {
              if (await ctrl.saveWhoCanMessage(v)) showSaved(`Messages set to ${AUDIENCE[v]}`);
            }}
          />
        )}
      </PhoneGroup>
      <PhoneGroup title="Manage your circle">
        <NavRow title="Blocked accounts" value={ctrl.blockedUsersList.length} {...row('blocked')} />
        {open === 'blocked' && <LimitedAccountsPanel only="Blocked" onOpenProfile={onOpenProfile} />}
        <NavRow title="Restricted accounts" value={restricted} {...row('restricted')} />
        {open === 'restricted' && <LimitedAccountsPanel only="Restricted" onOpenProfile={onOpenProfile} />}
      </PhoneGroup>
    </PhonePage>
  );
}

const QUESTIONS = [
  {
    title: 'Account & profile',
    items: [
      {
        q: 'How do I update my personal details?',
        a: 'Go to Profile Settings → Personal Information. Edit your name, email or phone number, then tap Save changes.',
      },
      {
        q: 'How do I reset my password?',
        a: 'Go to Profile Settings → Password & Security → Change password. If you are signed out, tap Forgot password on the login page.',
      },
      {
        q: 'Can I make my account private?',
        a: "Yes. Go to Friends & Social and turn on Private account. Only followers you approve will see your posts and stories. Your current followers won't be removed.",
      },
    ],
  },
  {
    title: 'Community & content',
    items: [
      {
        q: 'How do I manage who can message me?',
        a: 'Go to Friends & Social → Who can message you, then choose everyone, followers or no one.',
      },
      {
        q: 'How do I report a post or account?',
        a: 'Tap the three-dot menu on the post, profile or community and choose Report.',
      },
      {
        q: 'What happens when I block someone?',
        a: 'They are added to Blocked accounts in Friends & Social. You can unblock them there at any time.',
      },
    ],
  },
  {
    title: 'Getting more from INFLIQ',
    items: [
      {
        q: 'How do I get verified?',
        a: 'Go to Verified in Profile Settings, add your legal name and an ID or proof document, then send your request.',
      },
      {
        q: 'Where can I find creator tools?',
        a: 'Go to Tools in Profile Settings for insights, scheduled posts and your account type.',
      },
    ],
  },
];

export function PhoneFaq({ panel }: { panel: SettingsPanelState }) {
  const { faqSearch, setFaqSearch, setSettingsSection } = panel;
  const [openQuestion, setOpenQuestion] = useState(QUESTIONS[0].items[0].q);
  const search = faqSearch.trim().toLowerCase();
  const groups = QUESTIONS.map((g) => ({
    ...g,
    items: g.items.filter((i) => `${i.q} ${i.a}`.toLowerCase().includes(search)),
  })).filter((g) => g.items.length > 0);

  return (
    <PhonePage
      title="A little clarity"
      text="Quick answers to the questions we hear most."
      note={
        <button type="button" onClick={() => setSettingsSection('help')} className="cursor-pointer">
          Can&apos;t find an answer? Visit Help for personal support.
        </button>
      }
    >
      <label className={SEARCH_BOX}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={faqSearch}
          onChange={(e) => setFaqSearch(e.target.value)}
          placeholder="Search frequently asked questions"
          className={SEARCH_INPUT}
        />
      </label>
      {groups.map((g, i) => (
        <PhoneGroup key={g.title} title={g.title} first={i === 0}>
          {g.items.map((item) =>
            item.q === openQuestion ? (
              <button
                key={item.q}
                type="button"
                aria-expanded
                onClick={() => setOpenQuestion('')}
                className="w-full py-3.5 text-left text-[14px] leading-6 cursor-pointer"
              >
                <span className="flex items-center gap-3 font-bold text-black dark:text-white">
                  <span className="flex-1">{item.q}</span>
                  <ChevronUp className="h-[18px] w-[18px] shrink-0 text-[#545f71]" />
                </span>
                <span className="mt-2.5 block text-[#595959] dark:text-slate-300">{item.a}</span>
              </button>
            ) : (
              <NavRow key={item.q} title={item.q} expanded={false} onClick={() => setOpenQuestion(item.q)} />
            )
          )}
        </PhoneGroup>
      ))}
      {groups.length === 0 && (
        <p className="text-center text-[14px] text-[#595959] dark:text-slate-400">No questions found.</p>
      )}
    </PhonePage>
  );
}
