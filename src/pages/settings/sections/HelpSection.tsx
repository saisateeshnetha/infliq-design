/**
 * @module pages/settings/sections/HelpSection.tsx
 * Help topics, support tickets and problem reports.
 */
import toast from 'react-hot-toast';
import { Flag, Headphones, KeyRound, MessageCircle, Search, Shield, UserRoundCog, Users } from 'lucide-react';
import { errorMessage } from '@/utils/apiShapes';
import { problemReportSchema, validateWithSchema } from '@/schemas/validationSchemas';
import { SupportTicketDetail } from '@/pages/settings/components/SupportTicketDetail';
import { InfoCard, SettingsHead, SEARCH_BOX, NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const TOPICS = [
  {
    title: 'Account access',
    icon: KeyRound,
    desc: 'Login issues, password recovery and keeping your account secure.',
  },
  {
    title: 'Privacy and safety',
    icon: Shield,
    desc: 'Control your audience, report content and manage interactions.',
  },
  {
    title: 'Using INFLIQ',
    icon: Users,
    desc: 'Learn about posts, messages, profiles and community features.',
  },
  {
    title: 'Your information',
    icon: UserRoundCog,
    desc: 'Understand your data, permissions and account preferences.',
  },
];

export function HelpSection({ panel }: { panel: SettingsPanelState }) {
  const {
    supportTicketsOpen,
    setSupportTicketsOpen,
    createSupportTicket,
    openTicketId,
    setOpenTicketId,
    helpSearch,
    setHelpSearch,
    helpTopicDetail,
    setHelpTopicDetail,
    reportProblemOpen,
    setReportProblemOpen,
    reportProblemText,
    setReportProblemText,
    showSaved,
    supportTicketsData,
    ctrl,
  } = panel;

  const search = helpSearch.trim().toLowerCase();
  const topics = TOPICS.filter(
    (topic) => topic.title.toLowerCase().includes(search) || topic.desc.toLowerCase().includes(search)
  );

  return (
    <div className="space-y-6">
      <SettingsHead
        title="Help"
        text="Find answers, get support and tell us when something isn’t working."
        phoneTitle="We're here for you"
        phoneText="Get help with your account, report an issue or check in on a request."
      />

      <label className={SEARCH_BOX}>
        <Search className="h-4 w-4 text-[#475467] dark:text-slate-400" />
        <input
          type="text"
          value={helpSearch}
          onChange={(e) => setHelpSearch(e.target.value)}
          placeholder="How can we help?"
          className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[#737373]"
        />
      </label>

      <h2 className="text-[16px] font-bold text-black dark:text-white">Browse support topics</h2>

      <div className="md:hidden">
        {topics.map((topic) => (
          <NavRow
            key={topic.title}
            icon={topic.icon}
            title={topic.title}
            subtitle={topic.desc}
            onClick={() => setHelpTopicDetail(topic)}
          />
        ))}
        <NavRow
          icon={Flag}
          title="Report a problem"
          subtitle="Tell us what isn't working"
          expanded={reportProblemOpen}
          onClick={() => setReportProblemOpen((o) => !o)}
        />
      </div>
      <div className="grid grid-cols-2 gap-4 max-md:hidden">
        {topics.map((topic) => (
          <div
            key={topic.title}
            className="flex flex-col justify-between rounded-[16px] border border-[#e5e5ea] bg-white p-6 dark:border-white/10 dark:bg-[#111827]"
          >
            <div>
              <p className="text-[15.5px] font-bold text-black dark:text-white">
                {topic.title}
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-[#737373] dark:text-slate-400">
                {topic.desc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHelpTopicDetail(topic)}
              className="mt-6 text-left text-[13px] font-medium text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
            >
              Explore topic
            </button>
          </div>
        ))}
      </div>

      {helpTopicDetail && (
        <div className="rounded-[16px] border border-[#5f03ff]/30 bg-[#f2eefd]/70 p-5 dark:bg-[#5f03ff]/15">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold text-black dark:text-white">
              {helpTopicDetail.title}
            </p>
            <button
              type="button"
              onClick={() => setHelpTopicDetail(null)}
              className="text-xs font-semibold text-[#5f03ff] dark:text-[#b794ff] cursor-pointer"
            >
              Close
            </button>
          </div>
          <p className="mt-2 text-[13px] text-[#444] dark:text-slate-300">
            {helpTopicDetail.desc} Use Settings &gt; Password &amp; Security or Friends &amp; Social to adjust these controls immediately.
          </p>
        </div>
      )}

      <div className="border-t border-[#ececf1] pt-5 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 max-md:hidden">
          <div>
            <p className="text-[15px] font-bold text-black dark:text-white">
              Something not working?
            </p>
            <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
              Describe the issue and include details that can help us understand it.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReportProblemOpen((o) => !o)}
            className="h-[44px] rounded-[12px] bg-[#5f03ff] px-7 text-[13px] font-semibold text-white hover:bg-[#4900cc] cursor-pointer"
          >
            {reportProblemOpen ? 'Cancel' : 'Report a problem'}
          </button>
        </div>
        {reportProblemOpen && (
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
        )}
        <NavRow
          icon={MessageCircle}
          title="Your support requests"
          subtitle="View the status of reports and conversations with support"
          expanded={supportTicketsOpen}
          onClick={() => setSupportTicketsOpen((o) => !o)}
        />
        {supportTicketsOpen && (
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
        )}
      </div>
      <button
        type="button"
        onClick={() => setReportProblemOpen(true)}
        className="block w-full md:hidden cursor-pointer"
      >
        <InfoCard icon={Headphones} title="Need a hand?" text="Send our team a message and follow the reply here." />
      </button>
    </div>
  );
}
