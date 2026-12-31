/**
 * @module pages/settings/sections/FaqSection.tsx
 * Frequently asked questions with search.
 */
import { Search } from 'lucide-react';
import {
  FOOTNOTE,
  GROUP_TITLE,
  NavRow,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
  SECONDARY_BUTTON,
  SettingsHead,
} from '@/pages/settings/components/SettingsRows';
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
    <div>
      <SettingsHead title="Frequently asked questions" text="Quick answers to common questions about your INFLIQ account." />
      <label className={`mt-[31px] ${SEARCH_BOX}`}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={faqSearch}
          onChange={(e) => setFaqSearch(e.target.value)}
          placeholder="Search questions and topics"
          className={SEARCH_INPUT}
        />
      </label>
      <h2 className={`mt-[41px] mb-4 ${GROUP_TITLE}`}>Popular questions</h2>
      {faqItems.map((item, idx) =>
        openFaqIdx === idx ? (
          <button
            key={item.q}
            type="button"
            aria-expanded
            onClick={() => setOpenFaqIdx(-1)}
            className="mt-6 mb-2 flex min-h-[152px] flex-col justify-start w-full rounded-[15px] bg-[#f2eefd] px-6 py-5 text-left dark:bg-[#111827] cursor-pointer"
          >
            <span className="block text-[16px] leading-6 font-medium text-black dark:text-white">{item.q}</span>
            <span className="mt-4 block max-w-[920px] text-[14px] leading-6 text-[#595959] dark:text-slate-300">{item.a}</span>
          </button>
        ) : (
          <NavRow
            key={item.q}
            title={item.q}
            subtitle={item.cat}
            expanded={false}
            onClick={() => setOpenFaqIdx(idx)}
          />
        )
      )}
      {faqItems.length === 0 && <p className={FOOTNOTE}>No questions found.</p>}
      <div className="mt-[35px] md:mt-[45px] flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[16px] leading-6 font-medium text-black dark:text-white">Still need a hand?</p>
          <p className="mt-2 text-[14px] leading-6 text-[#595959] dark:text-slate-400">
            Visit Help to browse support topics or report a problem.
          </p>
        </div>
        <button type="button" onClick={() => setSettingsSection('help')} className={SECONDARY_BUTTON}>
          Visit Help
        </button>
      </div>
    </div>
  );
}
