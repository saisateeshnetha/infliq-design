/**
 * @module pages/settings/sections/LanguageSection.tsx
 * App language.
 */
import {
  FOOTNOTE,
  GROUP_TITLE,
  SEARCH_BOX,
  SEARCH_ICON,
  SEARCH_INPUT,
  SettingsHead,
} from '@/pages/settings/components/SettingsRows';
import { Search } from 'lucide-react';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function LanguageSection({ panel }: { panel: SettingsPanelState }) {
  const {
    langSearch,
    setLangSearch,
    filteredLanguages,
    showSaved,
    selectedLanguage,
    setSelectedLanguage,
    t,
  } = panel;

  return (
    <div>
      <SettingsHead
        title={t('settings.language', 'Language')}
        text={t('settings.language-sub', 'Choose the language used for menus, buttons and notifications.')}
      />
      <label className={`mt-[31px] ${SEARCH_BOX}`}>
        <Search className={SEARCH_ICON} />
        <input
          type="text"
          value={langSearch}
          onChange={(e) => setLangSearch(e.target.value)}
          placeholder={t('settings.searchLanguages', 'Search languages')}
          className={SEARCH_INPUT}
        />
      </label>
      <h2 className={`mt-[41px] mb-6 ${GROUP_TITLE}`}>{t('settings.appLanguage', 'App language')}</h2>
      {filteredLanguages.map((lang) => {
        const active = selectedLanguage === lang.id;
        return (
          <button
            key={lang.id}
            type="button"
            aria-pressed={active}
            onClick={async () => {
              if (await setSelectedLanguage(lang.id)) showSaved(`Language changed to ${lang.primary}`);
            }}
            className={`flex w-full items-center justify-between px-4 text-left cursor-pointer ${
              active
                ? 'h-16 rounded-[15px] bg-[#f2eefd] dark:bg-[#111827]'
                : 'h-[68px] border-b border-[#d9d9d9] dark:border-white/15'
            }`}
          >
            <span>
              <span
                className={`block text-[16px] leading-6 font-medium ${
                  active ? 'text-[#5f03ff] dark:text-[#b794ff]' : 'text-black dark:text-white'
                }`}
              >
                {lang.primary}
              </span>
              <span className={`mt-1 block ${FOOTNOTE}`}>{lang.secondary}</span>
            </span>
            {active && (
              <span className="mr-10 text-[14px] leading-6 text-[#5f03ff] dark:text-[#b794ff]">
                {t('common.selected', 'Selected')}
              </span>
            )}
          </button>
        );
      })}
      <p className={`mt-[35px] ${FOOTNOTE}`}>
        {t('settings.languageNote', 'This changes the app language, not the language of posts in your feed.')}
      </p>
    </div>
  );
}
