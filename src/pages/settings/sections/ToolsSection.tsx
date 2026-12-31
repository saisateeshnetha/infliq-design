/**
 * @module pages/settings/sections/ToolsSection.tsx
 * Activity, saved posts and account type.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';
import { ConfirmDialog } from '@/components/common';
import { PANEL_CLASS } from '@/components/common/ui';
import {
  DataSaverRow,
  Insights,
  Payments,
  StoryArchive,
  TimeSpent,
} from '@/pages/settings/components/ToolsExtrasPanel';
import { GROUP_TITLE, NavRow, SECONDARY_BUTTON, SettingsHead } from '@/pages/settings/components/SettingsRows';
import { useGetDataExportsQuery } from '@/services/api';
import { asList, formatDate, pick, errorMessage } from '@/utils/apiShapes';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

/** Asks for a copy of the account's data and shows how the last request is going. */
export function DownloadRow({
  panel,
  text = 'Request a copy of the information linked to your account',
}: {
  panel: SettingsPanelState;
  text?: string;
}) {
  const { ctrl, showSaved } = panel;
  const { data: exportsData } = useGetDataExportsQuery();
  const lastExport = asList(exportsData?.exports)[0];
  const exportStatus = pick(lastExport, 'status').replace(/_/g, ' ');
  const exportDate = formatDate(pick(lastExport, 'createdAt', 'created_at', 'requestedAt', 'requested_at'));
  const exportUrl = pick(lastExport, 'download_url', 'downloadUrl');
  const exportReady = exportStatus === 'ready' && exportUrl.startsWith('https://');

  return (
    <>
      <NavRow
        title="Download your information"
        icon={Download}
        subtitle={
          exportStatus
            ? `Last request: ${exportStatus}${exportDate ? ` · ${exportDate}` : ''}`
            : text
        }
        onClick={async () => {
          try {
            await ctrl.requestDataExport().unwrap();
            showSaved('Data export requested');
          } catch (error) {
            toast.error(errorMessage(error, 'Data export request failed'));
          }
        }}
      />
      {exportReady && (
        <a
          href={exportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block rounded-full bg-[#5f03ff] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#4900cc]"
        >
          Download file
        </a>
      )}
    </>
  );
}

export function AccountTypeChoices({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, showSaved, accountTypeChoice, setAccountTypeChoice } = panel;
  return (
    <div className="my-2 flex flex-wrap gap-2 rounded-[14px] bg-[#f7f7fa] p-4 dark:bg-[#111827]">
      {(['personal', 'creator', 'business'] as const).map((kind) => (
        <button
          key={kind}
          type="button"
          onClick={async () => {
            setAccountTypeChoice(kind);
            try {
              await ctrl.updateAccountType(kind).unwrap();
              showSaved(`Switched to ${kind} account`);
            } catch (error) {
              toast.error(errorMessage(error, 'Could not update account type'));
            }
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
            accountTypeChoice === kind
              ? 'bg-[#5f03ff] text-white'
              : 'bg-white text-black border border-black/10 dark:bg-[#141226] dark:text-white dark:border-white/15'
          }`}
        >
          {kind}
        </button>
      ))}
    </div>
  );
}

/** Opens the two ways to leave; each one asks again before anything happens. */
export function DeactivateRow({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, showSaved, onDeleteAccount } = panel;
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <NavRow
        title="Deactivation or deletion"
        subtitle="Temporarily deactivate your account or permanently delete it"
        danger
        expanded={open}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div className="flex flex-wrap items-center gap-3 py-4">
          {ctrl.deletionScheduledAt ? (
            <>
              <p className="w-full text-[14px] leading-6 text-[#e11d48] dark:text-[#fb7185]">
                Your account will be deleted on {formatDate(ctrl.deletionScheduledAt)}.
              </p>
              <button type="button" onClick={() => void ctrl.cancelAccountDeletion()} className={SECONDARY_BUTTON}>
                Cancel deletion
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setConfirming(true)} className={SECONDARY_BUTTON}>
                Deactivate account
              </button>
              <button type="button" onClick={onDeleteAccount} className={`${SECONDARY_BUTTON} text-[#e11d48]! dark:text-[#fb7185]!`}>
                Delete account
              </button>
            </>
          )}
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title="Deactivate your account?"
        description="Your profile and posts are hidden until you sign in again."
        confirmLabel="Deactivate"
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          setConfirming(false);
          try {
            await ctrl.deactivateAccount('User requested deactivation').unwrap();
            showSaved('Account deactivation submitted');
          } catch (error) {
            toast.error(errorMessage(error, 'Account deactivation failed'));
          }
        }}
      />
    </>
  );
}

export function ToolsSection({ panel }: { panel: SettingsPanelState }) {
  const { toolsSubPanel, setToolsSubPanel, userProfile, ctrl } = panel;
  const row = (part: NonNullable<typeof toolsSubPanel>) => ({
    expanded: toolsSubPanel === part,
    onClick: () => setToolsSubPanel((p) => (p === part ? null : part)),
  });

  return (
    <div className="[--nav-top:20px] [--nav-bottom:12px]">
      <SettingsHead title="Tools" text="Manage your activity, information and connected experiences." />
      <h2 className={`mt-[31px] mb-2 ${GROUP_TITLE}`}>Your account tools</h2>
      <NavRow
        title="Your activity"
        subtitle="Review posts, comments, likes and time spent on INFLIQ"
        {...row('activity')}
      />
      {toolsSubPanel === 'activity' && (
        <div className={PANEL_CLASS}>
          <p>
            {ctrl.myPosts.length} posts · {userProfile.stats.followers} followers · {ctrl.followingList.length} following
          </p>
          <TimeSpent />
          <DataSaverRow />
        </div>
      )}
      <NavRow
        title="Saved and archived content"
        subtitle="Revisit saved posts and manage content in your archive"
        {...row('saved')}
      />
      {toolsSubPanel === 'saved' && (
        <div className={PANEL_CLASS}>
          <p>
            {ctrl.savedPosts.length} saved · {ctrl.archivedPosts.length} archived. Your saved posts are in the Saved tab
            of your profile.
          </p>
          <StoryArchive />
        </div>
      )}
      <DownloadRow panel={panel} />
      <NavRow title="Apps and websites" subtitle="Review third-party services connected to your account" {...row('apps')} />
      {toolsSubPanel === 'apps' && (
        <p className={PANEL_CLASS}>There are no connected apps or websites to show.</p>
      )}
      <NavRow
        title="Account type and creator tools"
        subtitle="Explore professional settings and manage your account type"
        {...row('account-type')}
      />
      {toolsSubPanel === 'account-type' && (
        <>
          <AccountTypeChoices panel={panel} />
          <div className={PANEL_CLASS}>
            <Insights />
            <p className="pt-2 font-bold text-black dark:text-white">Payments</p>
            <Payments />
          </div>
        </>
      )}
      <h2 className={`mt-[51px] mb-2 ${GROUP_TITLE}`}>Account management</h2>
      <DeactivateRow panel={panel} />
    </div>
  );
}
