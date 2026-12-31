/**
 * @module pages/settings/phone/PhoneTools.tsx
 * Phone layout of Tools and Accessibility.
 */
import { useState } from 'react';
import {
  Activity,
  Archive,
  Bookmark,
  Calendar,
  ChartNoAxesCombined,
  Clock,
} from 'lucide-react';
import {
  useDeleteScheduledPostMutation,
  useGetScheduledPostsQuery,
  useGetTimeSpentQuery,
} from '@/services/api';
import { asList, formatDate, formatDuration, pick, runAction } from '@/utils/apiShapes';
import { ListStatus, PANEL_CLASS, SMALL_BTN } from '@/components/common/ui';
import {
  DataSaverRow,
  Insights,
  Payments,
  StoryArchive,
  TimeSpent,
} from '@/pages/settings/components/ToolsExtrasPanel';
import { TEXT_SIZES } from '@/pages/settings/settingsContent';
import { AccountTypeChoices, DownloadRow } from '@/pages/settings/sections/ToolsSection';
import { NavRow, PhoneGroup, PhoneNote, PhonePage, ToggleRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

function ScheduledPosts() {
  const { data, isLoading, isError } = useGetScheduledPostsQuery();
  const [cancelPost] = useDeleteScheduledPostMutation();
  const posts = asList(data?.posts);
  return (
    <div className={PANEL_CLASS}>
      <ListStatus loading={isLoading} error={isError} empty={posts.length === 0} emptyText="No scheduled posts." />
      {posts.map((p) => (
        <div key={pick(p, 'id')} className="flex items-center gap-3 py-1.5">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-black dark:text-white">
              {pick(p, 'caption', 'title') || 'Untitled post'}
            </span>
            {formatDate(pick(p, 'scheduledAt', 'scheduled_at', 'scheduledFor', 'scheduled_for'), true)}
          </span>
          <button
            type="button"
            onClick={() =>
              void runAction(cancelPost(pick(p, 'id')), 'Scheduled post cancelled', 'Could not cancel scheduled post')
            }
            className={SMALL_BTN}
          >
            Cancel
          </button>
        </div>
      ))}
    </div>
  );
}

type Tool = 'activity' | 'saved' | 'archive' | 'time' | 'insights' | 'scheduled';

export function PhoneTools({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, userProfile } = panel;
  const [open, setOpen] = useState<Tool | null>(null);
  const timeSpent = useGetTimeSpentQuery().data;
  const scheduled = asList(useGetScheduledPostsQuery().data?.posts).length;
  const row = (tool: Tool) => ({
    expanded: open === tool,
    onClick: () => setOpen((cur) => (cur === tool ? null : tool)),
  });

  return (
    <PhonePage
      title="More ways to make it yours"
      text="Manage your content, understand your activity and take control of your data."
      note="Make INFLIQ work a little better for you."
    >
      <PhoneGroup title="Content & activity" first>
        <NavRow icon={Activity} title="Your activity" subtitle="Posts, comments and reactions" {...row('activity')} />
        {open === 'activity' && (
          <PhoneNote>
            {ctrl.myPosts.length} posts · {ctrl.savedPosts.length} saved · {userProfile.stats.followers} followers ·{' '}
            {ctrl.followingList.length} following
            <Payments />
          </PhoneNote>
        )}
        <NavRow
          icon={Bookmark}
          title="Saved collections"
          subtitle="Everything you've kept for later"
          value={ctrl.savedPosts.length}
          {...row('saved')}
        />
        {open === 'saved' && (
          <PhoneNote>
            {ctrl.savedPosts.length === 0
              ? 'Nothing saved yet. Tap the bookmark on a post to keep it.'
              : 'Open the Saved tab on your profile to see these posts.'}
          </PhoneNote>
        )}
        <NavRow icon={Archive} title="Archive" subtitle="Stories and posts only you can see" {...row('archive')} />
        {open === 'archive' && (
          <div className={PANEL_CLASS}>
            <p>Archived posts: {ctrl.archivedPosts.length}</p>
            <StoryArchive />
          </div>
        )}
        <NavRow
          icon={Clock}
          title="Time spent"
          subtitle="Daily average this week"
          value={timeSpent ? formatDuration(timeSpent.avgDailySeconds ?? 0) : ''}
          {...row('time')}
        />
        {open === 'time' && (
          <div className={PANEL_CLASS}>
            <TimeSpent />
          </div>
        )}
      </PhoneGroup>
      <PhoneGroup title="Creator tools">
        <NavRow
          icon={ChartNoAxesCombined}
          title="Insights"
          subtitle="See how your content is performing"
          {...row('insights')}
        />
        {open === 'insights' && (
          <div className={PANEL_CLASS}>
            <Insights />
            <AccountTypeChoices panel={panel} />
          </div>
        )}
        <NavRow
          icon={Calendar}
          title="Scheduled posts"
          subtitle="Your upcoming content"
          value={scheduled}
          {...row('scheduled')}
        />
        {open === 'scheduled' && <ScheduledPosts />}
      </PhoneGroup>
      <PhoneGroup title="Data & storage">
        <DownloadRow panel={panel} text="Request a copy of your account data" />
        <DataSaverRow hint="Use less mobile data for videos" />
      </PhoneGroup>
    </PhonePage>
  );
}

export function PhoneAccessibility({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, showSaved, toggles, toggleSetting, setSettingsSection, setReportProblemOpen } = panel;
  const row = (key: string, title: string, subtitle: string) => (
    <ToggleRow title={title} subtitle={subtitle} checked={Boolean(toggles[key])} onChange={() => toggleSetting(key)} />
  );

  return (
    <PhonePage
      title="A more comfortable experience"
      text="Adjust how INFLIQ looks, sounds and moves to suit your needs."
      note="Some preferences also follow your device settings."
    >
      <PhoneGroup title="Vision & readability" first>
        <NavRow
          title="Text size"
          value={ctrl.textSize === 'medium' ? 'Default' : TEXT_SIZES[ctrl.textSize]}
          onClick={async () => {
            const order = Object.keys(TEXT_SIZES);
            const next = order[(order.indexOf(ctrl.textSize) + 1) % order.length];
            if (await ctrl.saveTextSize(next)) showSaved(`Text size set to ${TEXT_SIZES[next]}`);
          }}
        />
        <div className="rounded-[15px] bg-[#efefef] p-4 dark:bg-[#111827]">
          <p className="text-[12px] leading-4 font-medium text-[#595959] dark:text-slate-400">PREVIEW</p>
          <p className="mt-1.5 text-[0.875rem] leading-6 text-black dark:text-white">
            A space for every voice, including yours.
          </p>
        </div>
        {row('increaseContrast', 'Increase contrast', 'Make text and controls easier to see')}
        {row('imageDescriptions', 'Screen reader descriptions', 'Read image descriptions when available')}
      </PhoneGroup>
      <PhoneGroup title="Motion & media">
        {row('reduceMotion', 'Reduce motion', 'Limit animations and moving effects')}
        {row('autoplayVideos', 'Autoplay videos', 'Play videos as you scroll')}
        {row('showCaptions', 'Always show captions', 'Display captions when available')}
      </PhoneGroup>
      <PhoneGroup title="Audio">
        <NavRow
          title="Accessibility feedback"
          subtitle="Tell us how we can improve"
          onClick={() => {
            setReportProblemOpen(true);
            setSettingsSection('help');
          }}
        />
      </PhoneGroup>
    </PhonePage>
  );
}
