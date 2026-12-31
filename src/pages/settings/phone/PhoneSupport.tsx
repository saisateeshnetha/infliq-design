/**
 * @module pages/settings/phone/PhoneSupport.tsx
 * Phone layout of Help, About and Verified.
 */
import { useState } from 'react';
import {
  BadgeCheck,
  Flag,
  Globe,
  Headphones,
  Heart,
  IdCard,
  KeyRound,
  MessageCircle,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import wordmarkDark from '@/assets/logo-wordmark-dark.svg';
import wordmarkLight from '@/assets/logo-wordmark-light.svg';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { useGetSupportTicketsQuery } from '@/services/api';
import { asList, formatDate, pick } from '@/utils/apiShapes';
import { aboutPolicies, policyPage } from '@/pages/settings/settingsContent';
import { ReportProblemForm, SupportTickets } from '@/pages/settings/sections/HelpSection';
import {
  RequestVerificationButton,
  VerificationChecklist,
  VerificationForm,
} from '@/pages/settings/sections/VerifiedSection';
import { BadgeVisibilityRow } from '@/pages/settings/components/ToolsExtrasPanel';
import {
  InfoCard,
  NavRow,
  PhoneGroup,
  PhoneNote,
  PhonePage,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
} from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const WEBSITE = 'www.infliq.in';

/** The order the design lists policies in; anything else follows. */
const POLICY_ORDER = ['terms', 'privacy', 'community', 'open-source'];
const policyRank = (title: string) => {
  const i = POLICY_ORDER.findIndex((word) => title.toLowerCase().includes(word));
  return i < 0 ? POLICY_ORDER.length : i;
};

export function PhoneHelp({ panel }: { panel: SettingsPanelState }) {
  const {
    helpSearch,
    setHelpSearch,
    reportProblemOpen,
    setReportProblemOpen,
    supportTicketsOpen,
    setSupportTicketsOpen,
    settingsContent,
  } = panel;
  const [open, setOpen] = useState<string | null>(null);
  const latest = asList(useGetSupportTicketsQuery().data?.tickets)[0];
  const guidelines = aboutPolicies(settingsContent?.policies).find(([title]) => /community/i.test(title));
  const search = helpSearch.trim().toLowerCase();
  const topics = [
    {
      icon: KeyRound,
      title: 'Account access & recovery',
      text: 'Login, passwords and security',
      body: 'Change your password, turn on two-factor authentication and review your devices in Password & Security. If you are signed out, tap Forgot password on the login page.',
    },
    {
      icon: Shield,
      title: 'Privacy & safety',
      text: 'Protect your information and your space',
      body: 'Choose who can tag or message you, make your account private and manage blocked accounts in Friends & Social.',
    },
    { icon: Flag, title: 'Report a problem', text: "Tell us what isn't working", body: '' },
    {
      icon: Users,
      title: 'Community guidelines',
      text: "Understand what's welcome here",
      body: guidelines?.[2] || guidelines?.[1] || '',
    },
  ].filter((topic) => `${topic.title} ${topic.text}`.toLowerCase().includes(search));

  return (
    <PhonePage
      title="We're here for you"
      text="Get help with your account, report an issue or check in on a request."
      note="Support is available Monday–Friday, 9 AM–6 PM."
    >
      <label className={SEARCH_BOX}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={helpSearch}
          onChange={(e) => setHelpSearch(e.target.value)}
          placeholder="Search the help center"
          className={SEARCH_INPUT}
        />
      </label>
      <PhoneGroup title="How can we help?" first>
        {topics.map((topic) => {
          const isReport = topic.icon === Flag;
          const expanded = isReport ? reportProblemOpen : open === topic.title;
          return (
            <div key={topic.title}>
              <NavRow
                icon={topic.icon}
                title={topic.title}
                subtitle={topic.text}
                expanded={expanded}
                onClick={() =>
                  isReport
                    ? setReportProblemOpen((o) => !o)
                    : setOpen((cur) => (cur === topic.title ? null : topic.title))
                }
              />
              {expanded && (isReport ? <ReportProblemForm panel={panel} /> : <PhoneNote>{topic.body}</PhoneNote>)}
            </div>
          );
        })}
        {topics.length === 0 && <PhoneNote>No help topics found.</PhoneNote>}
      </PhoneGroup>
      <PhoneGroup title="Your support requests">
        {latest && (
          <NavRow
            icon={MessageCircle}
            title={pick(latest, 'subject') || 'Support request'}
            subtitle={`Sent ${formatDate(pick(latest, 'created_at', 'createdAt'))}`}
            value={(pick(latest, 'status') || 'open').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())}
            onClick={() => setSupportTicketsOpen(true)}
          />
        )}
        <NavRow
          title="View all requests"
          expanded={supportTicketsOpen}
          onClick={() => setSupportTicketsOpen((o) => !o)}
        />
        {supportTicketsOpen && <SupportTickets panel={panel} />}
      </PhoneGroup>
      <InfoCard icon={Headphones} title="Need a hand?" text="Send our team a message. We usually reply within 24 hours." />
      <button
        type="button"
        onClick={() => {
          setHelpSearch('');
          setReportProblemOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="h-[55px] w-full rounded-[10px] bg-[#5f03ff] text-[16px] font-medium text-white cursor-pointer"
      >
        Contact support
      </button>
    </PhonePage>
  );
}

export function PhoneAbout({ panel }: { panel: SettingsPanelState }) {
  const { settingsContent, isDark, setSettingsSection } = panel;
  const [open, setOpen] = useState<string | null>(null);
  const row = (key: string) => ({
    expanded: open === key,
    onClick: () => setOpen((cur) => (cur === key ? null : key)),
  });
  const policies = aboutPolicies(settingsContent?.policies)
    .slice()
    .sort((a, b) => policyRank(a[0]) - policyRank(b[0]));

  return (
    <PhonePage
      top={
        <div className="flex flex-col items-center gap-2.5 py-6 text-center text-[#595959] dark:text-slate-400">
          <img src={isDark ? wordmarkLight : wordmarkDark} alt="INFLIQ" className="h-[33px] w-[128px]" />
          <p className="text-[14px] leading-6">Real people. Meaningful connections.</p>
          <p className="text-[12px] leading-4 font-medium">Version V.01</p>
        </div>
      }
      title="A place to be yourself"
      text="INFLIQ brings people, ideas and communities together. Share what inspires you and connect over what you love."
      note="© 2026 INFLIQ. All rights reserved."
    >
      <PhoneGroup title="About INFLIQ">
        <NavRow icon={Sparkles} title="What's new" subtitle="Improvements in this release" {...row('new')} />
        {open === 'new' && (
          <PhoneNote>
            See who is tagged on a post, pick up saved drafts where you left off and find every setting in one tidy place
            on your phone.
          </PhoneNote>
        )}
        <NavRow icon={Heart} title="Our story" {...row('story')} />
        {open === 'story' && (
          <PhoneNote>
            {String(
              settingsContent?.about?.description ||
                'Share what inspires you, discover new perspectives and connect with the communities that matter to you.'
            )}
          </PhoneNote>
        )}
        <NavRow
          icon={Globe}
          title="Visit our website"
          value={WEBSITE}
          onClick={() => window.open(`https://${WEBSITE}/`, '_blank', 'noopener')}
        />
      </PhoneGroup>
      <PhoneGroup title="Legal & policies">
        {policies.map(([title, subtitle, body]) => (
          <div key={title}>
            <NavRow title={title} {...row(title)} />
            {open === title && (
              <div className="pb-3 text-[14px]">
                <PhoneNote>{body || subtitle}</PhoneNote>
                {policyPage(title) && (
                  <button
                    type="button"
                    onClick={() => setSettingsSection(policyPage(title) as string)}
                    className="mt-2 block font-medium text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
                  >
                    Read the full page
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </PhoneGroup>
    </PhonePage>
  );
}

export function PhoneVerified({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, toggles, setSettingsSection } = panel;
  const { userProfile } = ctrl;
  const [open, setOpen] = useState<'identity' | 'guidelines' | null>(null);
  const isVerified = Boolean(ctrl.verificationStatus?.isVerified);
  const requested = pick(asList([ctrl.verificationStatus?.latestRequest])[0], 'status').replace(/_/g, ' ');
  const twoFactor = Boolean(toggles.twoFactor);

  return (
    <PhonePage
      top={
        <div className="flex flex-col items-center pt-[18px] pb-[18px]">
          <img src={userProfile.avatar} alt="" className="h-16 w-16 rounded-full object-cover" />
          <p className="mt-3 text-[18px] leading-6 font-bold text-black dark:text-white">{userProfile.name}</p>
          <p className="mt-3 flex h-6 items-center gap-1.5 text-[12px] leading-4 font-medium text-black dark:text-slate-300">
            {isVerified && <VerifiedBadge size={14} />}
            {isVerified ? 'Verified' : 'Not verified yet'}
          </p>
        </div>
      }
      title="Authentically you"
      text="Your verified badge helps people know they're connecting with the real you."
      note="Verification confirms authenticity, not endorsement."
    >
      <InfoCard
        icon={BadgeCheck}
        title={isVerified ? 'Your account is verified' : 'Stand out as yourself'}
        text={
          isVerified
            ? 'Your badge is visible on your profile and posts.'
            : 'A verified badge helps people identify the real account behind a creator, public figure or brand.'
        }
      />
      <PhoneGroup title="Your verification" first>
        <NavRow
          icon={IdCard}
          title="Identity verification"
          subtitle={isVerified ? 'Your identity is confirmed' : 'Send an ID or proof document'}
          value={isVerified ? 'Complete' : requested.replace(/^./, (c) => c.toUpperCase()) || 'Not started'}
          expanded={open === 'identity'}
          onClick={() => setOpen((o) => (o === 'identity' ? null : 'identity'))}
        />
        {open === 'identity' &&
          (isVerified ? (
            <PhoneNote>There is nothing more to do.</PhoneNote>
          ) : (
            <div className="space-y-4 pb-3">
              <VerificationForm panel={panel} />
              <RequestVerificationButton panel={panel} />
            </div>
          ))}
        <NavRow
          icon={ShieldCheck}
          title="Account protection"
          subtitle={`Two-factor authentication is ${twoFactor ? 'enabled' : 'off'}`}
          value={twoFactor ? 'Active' : 'Off'}
          onClick={() => setSettingsSection('password-security')}
        />
      </PhoneGroup>
      <PhoneGroup title="Manage verification">
        <NavRow
          title="Verification details"
          subtitle="Review your account information"
          onClick={() => setSettingsSection('personal-info')}
        />
        {isVerified && <BadgeVisibilityRow label="Badge visibility" hint="Shown on your profile and posts" />}
        <NavRow
          title="Verification guidelines"
          expanded={open === 'guidelines'}
          onClick={() => setOpen((o) => (o === 'guidelines' ? null : 'guidelines'))}
        />
        {open === 'guidelines' && <VerificationChecklist panel={panel} />}
        <NavRow title="Get verification support" onClick={() => setSettingsSection('help')} />
      </PhoneGroup>
    </PhonePage>
  );
}
