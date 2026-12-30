/**
 * @module pages/settings/components/SecurityExtrasPanel.tsx
 * Two-factor recovery codes and the log of security emails sent to the account.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  useGenerate2faRecoveryCodesMutation,
  useGetSecurityEmailsQuery,
} from '@/services/api';
import { asList, errorMessage, formatDate, pick } from '@/utils/apiShapes';
import { ConfirmDialog } from '@/components/common';
import { ListStatus, PANEL_CLASS, SMALL_BTN } from '@/components/common/ui';

export function SecurityExtrasPanel({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const [codes, setCodes] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [emailsOpen, setEmailsOpen] = useState(false);
  const [generateCodes, { isLoading }] = useGenerate2faRecoveryCodesMutation();
  const emails = useGetSecurityEmailsQuery(undefined, { skip: !emailsOpen });
  const rows = asList(emails.data?.emails);

  const generate = async () => {
    setConfirmOpen(false);
    try {
      const res = await generateCodes().unwrap();
      const next = res.codes ?? res.recoveryCodes ?? [];
      setCodes(next);
      if (next.length === 0) toast.error('The server returned no recovery codes');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not generate recovery codes'));
    }
  };

  return (
    <div className="space-y-4 border-t border-[#ececf1] pt-5 dark:border-white/10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-black dark:text-white">Recovery codes</h2>
          <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
            {twoFactorEnabled
              ? 'One-time codes for signing in when you can’t receive a 2FA code.'
              : 'Turn on two-factor authentication to use recovery codes.'}
          </p>
        </div>
        <button
          type="button"
          disabled={isLoading || !twoFactorEnabled}
          onClick={() => setConfirmOpen(true)}
          className={SMALL_BTN}
        >
          {isLoading ? 'Generating…' : 'Generate codes'}
        </button>
      </div>
      {codes.length > 0 && (
        <div className={PANEL_CLASS}>
          <p className="font-semibold">Save these now. They won’t be shown again.</p>
          <ul className="grid grid-cols-2 gap-2 font-mono text-sm text-black dark:text-white">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(codes.join('\n')).then(
                () => toast.success('Recovery codes copied'),
                () => toast.error('Could not copy. Select the codes instead.')
              );
            }}
            className={SMALL_BTN}
          >
            Copy codes
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-black dark:text-white">Security emails</h2>
          <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
            Check whether a security email really came from INFLIQ.
          </p>
        </div>
        <button type="button" onClick={() => setEmailsOpen((o) => !o)} className={SMALL_BTN}>
          {emailsOpen ? 'Hide' : 'View emails'}
        </button>
      </div>
      {emailsOpen && (
        <div className={`${PANEL_CLASS} max-h-72 overflow-y-auto`}>
          <ListStatus
            loading={emails.isLoading}
            error={emails.isError}
            empty={rows.length === 0}
            emptyText="No security emails yet."
          />
          {rows.map((e, i) => (
            <div key={pick(e, 'id') || i} className="flex justify-between gap-3">
              <span className="font-semibold text-black dark:text-white">{pick(e, 'subject')}</span>
              <span className="shrink-0">{formatDate(pick(e, 'sent_at', 'sentAt'), true)}</span>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Generate new recovery codes?"
        description="You’ll get 8 new one-time codes. Any codes you saved earlier may stop working."
        confirmLabel="Generate"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void generate()}
      />
    </div>
  );
}
