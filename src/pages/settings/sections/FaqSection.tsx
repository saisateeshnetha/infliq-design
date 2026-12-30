/**
 * @module pages/settings/sections/FaqSection.tsx
 * Frequently asked questions with search.
 */
import { ChevronUp, Search } from 'lucide-react';
import { NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function FaqSection({ panel }: { panel: SettingsPanelState }) {
  const {
    faqSearch,
    setFaqSearch,
    openFaqIdx,
    setOpenFaqIdx,
    faqItems,
    setSettingsSection,
  } = panel;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Frequently asked questions
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Quick answers to common questions about your INFLIQ account.
        </p>
      </div>

      <label className="flex h-[50px] items-center gap-3 rounded-[15px] border border-[#d0d5dd] px-4 dark:border-white/15 dark:bg-[#111827]">
        <Search className="h-4 w-4 text-[#475467] dark:text-slate-400" />
        <input
          type="text"
          value={faqSearch}
          onChange={(e) => setFaqSearch(e.target.value)}
          placeholder="Search questions and topics"
          className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[#737373]"
        />
      </label>

      <h2 className="text-[16px] font-bold text-black dark:text-white">Popular questions</h2>

      <div className="space-y-1">
        {faqItems.map((item, idx) => {
          const expanded = openFaqIdx === idx;
          return expanded ? (
            <div
              key={item.q}
              onClick={() => setOpenFaqIdx(-1)}
              className="rounded-[15px] bg-[#f2eefd] p-5 dark:bg-[#5f03ff]/15 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-[14.5px] font-semibold text-black dark:text-white">{item.q}</p>
                <ChevronUp className="h-4 w-4 shrink-0 text-[#5f03ff] dark:text-[#b794ff]" />
              </div>
              <p className="mt-2.5 text-[13px] leading-relaxed text-[#555555] dark:text-slate-300">
                {item.a}
              </p>
            </div>
          ) : (
            <NavRow
              key={item.q}
              title={item.q}
              subtitle={item.cat}
              expanded={false}
              onClick={() => setOpenFaqIdx(idx)}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-4">
        <div>
          <p className="text-[14.5px] font-bold text-black dark:text-white">
            Still need a hand?
          </p>
          <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
            Visit Help to browse support topics or report a problem.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSettingsSection('help')}
          className="h-[42px] rounded-full border border-[#d0d5dd] px-7 text-[13px] font-semibold text-black hover:border-[#5f03ff] dark:border-white/20 dark:text-white cursor-pointer"
        >
          Visit Help
        </button>
      </div>
    </div>
  );
}
