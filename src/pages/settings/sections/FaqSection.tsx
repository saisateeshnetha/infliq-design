/**
 * @module pages/settings/sections/FaqSection.tsx
 * Frequently asked questions with search.
 */
import { ChevronUp, Search } from 'lucide-react';
import { SettingsHead, SEARCH_BOX, NavRow } from '@/pages/settings/components/SettingsRows';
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
      <SettingsHead
        title="Frequently asked questions"
        text="Quick answers to common questions about your INFLIQ account."
        phoneTitle="A little clarity"
        phoneText="Quick answers to the questions we hear most."
      />

      <label className={SEARCH_BOX}>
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
              className="rounded-[15px] bg-[#f2eefd] p-5 dark:bg-[#5f03ff]/15 max-md:rounded-none max-md:bg-transparent max-md:px-0 max-md:py-2.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-[14.5px] font-semibold text-black max-md:text-[14px] max-md:leading-6 max-md:font-bold dark:text-white">{item.q}</p>
                <ChevronUp className="h-4 w-4 shrink-0 text-[#5f03ff] dark:text-[#b794ff]" />
              </div>
              <p className="mt-2.5 text-[13px] leading-relaxed text-[#555555] max-md:mt-2 max-md:text-[14px] max-md:leading-6 dark:text-slate-300">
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

      <div className="flex items-center justify-between gap-4 pt-4">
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
          className="h-[42px] shrink-0 rounded-full border border-[#d0d5dd] px-7 text-[13px] font-semibold text-black hover:border-[#5f03ff] dark:border-white/20 dark:text-white cursor-pointer"
        >
          Visit Help
        </button>
      </div>
    </div>
  );
}
