/**
 * @module pages/settings/sections/ToolsSection.tsx
 * Activity, saved posts and account type.
 */
import toast from 'react-hot-toast';
import { Activity, Bookmark, Download, UserCog } from 'lucide-react';
import { ToolsExtrasPanel } from '@/pages/settings/components/ToolsExtrasPanel';
import { SettingsHead, NavRow } from '@/pages/settings/components/SettingsRows';
import { useGetDataExportsQuery } from '@/services/api';
import { asList, formatDate, pick, errorMessage } from '@/utils/apiShapes';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function ToolsSection({ panel }: { panel: SettingsPanelState }) {
  const {
    toolsSubPanel,
    setToolsSubPanel,
    accountTypeChoice,
    setAccountTypeChoice,
    userProfile,
    showSaved,
    ctrl,
  } = panel;
  const { data: exportsData } = useGetDataExportsQuery();
  const lastExport = asList(exportsData?.exports)[0];
  const exportStatus = pick(lastExport, 'status').replace(/_/g, ' ');
  const exportDate = formatDate(pick(lastExport, 'createdAt', 'created_at', 'requestedAt', 'requested_at'));
  const exportUrl = pick(lastExport, 'download_url', 'downloadUrl');
  const exportReady = exportStatus === 'ready' && exportUrl.startsWith('https://');

  return (
    <div className="space-y-5">
      <SettingsHead
        title="Tools"
        text="Manage your activity, information and connected experiences."
        phoneTitle="More ways to make it yours"
        phoneText="Manage your content, understand your activity and take control of your data."
      />

      <h2 className="text-[16px] font-bold text-black dark:text-white">Your account tools</h2>

      <div>
        <NavRow
          title="Your activity"
          icon={Activity}
          subtitle={`${ctrl.myPosts.length} published posts · ${ctrl.followingList.length} following`}
          expanded={toolsSubPanel === 'activity'}
          onClick={() => setToolsSubPanel((p) => (p === 'activity' ? null : 'activity'))}
        />
        {toolsSubPanel === 'activity' && (
          <div className="my-2 rounded-[14px] bg-[#f7f7fa] p-4 text-xs text-[#444] dark:bg-[#111827] dark:text-slate-300">
            Posts created: <span className="font-bold">{ctrl.myPosts.length}</span> · Saved items:{' '}
            <span className="font-bold">{ctrl.savedPosts.length}</span> · Followers:{' '}
            <span className="font-bold">{userProfile.stats.followers}</span>
          </div>
        )}
        <NavRow
          title="Saved and archived content"
          icon={Bookmark}
          subtitle={`${ctrl.savedPosts.length} saved · ${ctrl.archivedPosts.length} archived`}
          expanded={toolsSubPanel === 'saved'}
          onClick={() => setToolsSubPanel((p) => (p === 'saved' ? null : 'saved'))}
        />
        {toolsSubPanel === 'saved' && (
          <div className="my-2 rounded-[14px] bg-[#f7f7fa] p-4 text-xs text-[#444] dark:bg-[#111827] dark:text-slate-300">
            {ctrl.savedPosts.length === 0 && ctrl.archivedPosts.length === 0
              ? 'No saved or archived posts yet. Bookmark or archive posts from the Feed to access them here.'
              : `You have ${ctrl.savedPosts.length} saved post(s) and ${ctrl.archivedPosts.length} archived post(s) synced with your account.`}
          </div>
        )}
        <NavRow
          title="Download your information"
          icon={Download}
          subtitle={
            exportStatus
              ? `Last request: ${exportStatus}${exportDate ? ` · ${exportDate}` : ''}`
              : 'Request a copy of the information linked to your account'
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
        <NavRow
          title="Account type and creator tools"
          icon={UserCog}
          subtitle={`Current: ${accountTypeChoice} account`}
          expanded={toolsSubPanel === 'account-type'}
          onClick={() => setToolsSubPanel((p) => (p === 'account-type' ? null : 'account-type'))}
        />
        {toolsSubPanel === 'account-type' && (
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
        )}
      </div>

      <ToolsExtrasPanel isVerified={Boolean(ctrl.verificationStatus?.isVerified)} />

      <h2 className="pt-4 text-[16px] font-bold text-black dark:text-white">
        Account management
      </h2>
      <NavRow
        title="Deactivation or deletion"
        subtitle="Temporarily deactivate your account or permanently delete it"
        danger
        onClick={async () => {
          try {
            await ctrl.deactivateAccount('User requested deactivation').unwrap();
            showSaved('Account deactivation submitted');
          } catch (error) {
            toast.error(errorMessage(error, 'Account deactivation failed'));
          }
        }}
      />
    </div>
  );
}
