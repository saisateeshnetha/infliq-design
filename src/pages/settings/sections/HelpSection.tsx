/**
 * @module pages/settings/sections/HelpSection.tsx
 * Help topics, support tickets and problem reports.
 */
import toast from 'react-hot-toast';
import { Search } from 'lucide-react';
import { errorMessage } from '@/utils/apiShapes';
import { problemReportSchema, validateWithSchema } from '@/schemas/validationSchemas';
import { SupportTicketDetail } from '@/pages/settings/components/SupportTicketDetail';
import {
  GROUP_TITLE,
  NavRow,
  PRIMARY_BUTTON,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
  SettingsHead,
} from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const TOPICS = [
  {
    title: 'Account access',
    desc: 'Login issues, password recovery and keeping your account secure.',
    more: 'Change your password, turn on two-factor authentication and review your devices in Password & Security.',
  },
  {
    title: 'Privacy and safety',
    desc: 'Control your audience, report content and manage interactions.',
    more: 'Make your account private, choose who can tag you and manage blocked accounts in Friends & Social.',
  },
  {
    title: 'Using INFLIQ',
    desc: 'Learn about posts, messages, profiles and community features.',
    more: 'Find quick answers to common questions in FAQ.',
  },
  {
    title: 'Your information',
    desc: 'Understand your data, permissions and account preferences.',
    more: 'Update your details in Personal Information and request a copy of your data in Tools.',
  },
];

/** Sends a problem report to support. */
export function ReportProblemForm({ panel }: { panel: SettingsPanelState }) {
  const {
    createSupportTicket,
    setReportProblemOpen,
    reportProblemText,
    setReportProblemText,
    showSaved,
    ctrl,
  } = panel;

  return (
    <>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const check = validateWithSchema(problemReportSchema, {
            reason: reportProblemText,
          });
          if (!check.success) {
            toast.error(check.error);
            return;
          }
          try {
            await createSupportTicket({
              subject: 'Bug Report',
              description: check.data.reason,
              category: 'bug',
            }).unwrap();
          } catch {
            try {
              await ctrl.submitContentReport(check.data.reason, 'bug').unwrap();
            } catch (error) {
              toast.error(errorMessage(error, 'Could not send your report. Please try again.'));
              return;
            }
          }
          setReportProblemText('');
          setReportProblemOpen(false);
          showSaved('Problem report submitted — thank you!');
        }}
        className="mb-4 space-y-3 rounded-[14px] border border-[#e5e5ea] bg-[#fafafa] p-4 dark:border-white/10 dark:bg-[#111827]"
      >
        <textarea
          rows={3}
          value={reportProblemText}
          onChange={(e) => setReportProblemText(e.target.value)}
          placeholder="Describe what happened..."
          className="w-full rounded-[12px] border border-[#d0d5dd] bg-white p-3 text-xs outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
        />
        <button
          type="submit"
          className="h-9 rounded-[10px] bg-[#5f03ff] px-5 text-xs font-semibold text-white hover:bg-[#4900cc] cursor-pointer"
        >
          Submit report
        </button>
      </form>
    </>
  );
}

/** Requests already sent to support. */
export function SupportTickets({ panel }: { panel: SettingsPanelState }) {
  const {
    openTicketId,
    setOpenTicketId,
    supportTicketsData,
  } = panel;

  return (
    <>
      <div className="mt-2 space-y-2 rounded-[14px] border border-[#e5e5ea] bg-[#fafafa] p-4 dark:border-white/10 dark:bg-[#111827]">
        {Array.isArray(supportTicketsData?.tickets) && supportTicketsData.tickets.length > 0 ? (
          (supportTicketsData.tickets as Array<Record<string, unknown>>).map((t) => (
            <div
              key={String(t.id)}
              className="rounded-xl border border-black/5 bg-white p-3 text-xs dark:border-white/10 dark:bg-[#141226]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-black dark:text-white">
                  {String(t.subject || 'Support Ticket')}
                </span>
                <span className="rounded-full bg-[#f2eefd] px-2.5 py-0.5 text-[10px] font-semibold text-[#5f03ff] uppercase dark:bg-[#5f03ff]/20 dark:text-[#b794ff]">
                  {String(t.status || 'open')}
                </span>
              </div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                {String(t.description || '')}
              </p>
              {Boolean(t.admin_reply ?? t.adminReply) && (
                <p className="mt-2 rounded-lg bg-[#f2eefd]/70 p-2 text-[11px] text-[#3c00ae] dark:bg-[#5f03ff]/15 dark:text-[#c4b5fd]">
                  <strong>Support reply:</strong> {String(t.admin_reply ?? t.adminReply)}
                </p>
              )}
              <button
                type="button"
                aria-expanded={openTicketId === String(t.id)}
                onClick={() =>
                  setOpenTicketId((cur) => (cur === String(t.id) ? null : String(t.id)))
                }
                className="mt-2 font-semibold text-[#5f03ff] dark:text-[#b794ff] cursor-pointer"
              >
                {openTicketId === String(t.id) ? 'Hide details' : 'View details'}
              </button>
              {openTicketId === String(t.id) && <SupportTicketDetail id={String(t.id)} />}
            </div>
          ))
        ) : (
          <p className="py-2 text-center text-xs text-slate-500 dark:text-slate-400">
            No support tickets submitted yet.
          </p>
        )}
      </div>
    </>
  );
}

export function HelpSection({ panel }: { panel: SettingsPanelState }) {
  const {
    supportTicketsOpen,
    setSupportTicketsOpen,
    helpSearch,
    setHelpSearch,
    helpTopicDetail,
    setHelpTopicDetail,
    reportProblemOpen,
    setReportProblemOpen,
  } = panel;

  const search = helpSearch.trim().toLowerCase();
  const topics = TOPICS.filter(
    (topic) => topic.title.toLowerCase().includes(search) || topic.desc.toLowerCase().includes(search)
  );

  return (
    <div className="[--nav-top:0px] [--nav-bottom:0px]">
      <SettingsHead title="Help" text="Find answers, get support and tell us when something isn’t working." />
      <label className={`mt-[31px] ${SEARCH_BOX}`}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={helpSearch}
          onChange={(e) => setHelpSearch(e.target.value)}
          placeholder="How can we help?"
          className={SEARCH_INPUT}
        />
      </label>
      <h2 className={`mt-[41px] mb-6 ${GROUP_TITLE}`}>Browse support topics</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        {topics.map((topic) => {
          const expanded = helpTopicDetail?.title === topic.title;
          return (
            <div
              key={topic.title}
              className="flex min-h-[172px] flex-col rounded-[15px] border border-[#d9d9d9] bg-white p-[23px] dark:border-white/15 dark:bg-[#111827]"
            >
              <p className={GROUP_TITLE}>{topic.title}</p>
              <p className="mt-3 text-[14px] leading-6 text-[#595959] dark:text-slate-400">{topic.desc}</p>
              {expanded && <p className="mt-2 text-[14px] leading-6 text-black dark:text-slate-200">{topic.more}</p>}
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setHelpTopicDetail(expanded ? null : topic)}
                className="mt-auto pt-3 text-left text-[16px] leading-6 font-medium text-[#5f03ff] dark:text-[#b794ff] cursor-pointer"
              >
                {expanded ? 'Show less' : 'Explore topic'}
              </button>
            </div>
          );
        })}
      </div>
      <div className="mt-[52px] flex flex-wrap items-start justify-between gap-4 border-t border-[#d9d9d9] pt-[27px] dark:border-white/15">
        <div className="pt-1">
          <h2 className={GROUP_TITLE}>Something not working?</h2>
          <p className="mt-2 text-[14px] leading-6 text-[#595959] dark:text-slate-400">
            Describe the issue and include details that can help us understand it.
          </p>
        </div>
        <button type="button" onClick={() => setReportProblemOpen((o) => !o)} className={PRIMARY_BUTTON}>
          {reportProblemOpen ? 'Cancel' : 'Report a problem'}
        </button>
      </div>
      {reportProblemOpen && (
        <div className="mt-5">
          <ReportProblemForm panel={panel} />
        </div>
      )}
      <div className="mt-7 *:border-0">
        <NavRow
          title="Your support requests"
          subtitle="View the status of reports and conversations with support"
          expanded={supportTicketsOpen}
          onClick={() => setSupportTicketsOpen((o) => !o)}
        />
      </div>
      {supportTicketsOpen && <SupportTickets panel={panel} />}
    </div>
  );
}
