/**
 * @module pages/settings/sections/LanguageSection.tsx
 * App language.
 */
import { SettingsHead, SEARCH_BOX } from '@/pages/settings/components/SettingsRows';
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
    <div className="space-y-5">
      <SettingsHead
        title={t('settings.language', 'Language')}
        text={t('settings.language-sub', 'Choose the language used for menus, buttons and notifications.')}
        phoneTitle="Speak your language"
        phoneText="Choose the language you feel most at home in."
      />

      <label className={SEARCH_BOX}>
        <Search className="h-4 w-4 text-[#475467] dark:text-slate-400" />
        <input
          type="text"
          value={langSearch}
          onChange={(e) => setLangSearch(e.target.value)}
          placeholder={t('settings.searchLanguages', 'Search languages')}
          className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[#737373]"
        />
      </label>

      <h2 className="text-[16px] font-bold text-black dark:text-white">
        {t('settings.appLanguage', 'App language')}
      </h2>

      <div className="divide-y divide-[#ececf1] dark:divide-white/10">
        {filteredLanguages.map((lang) => {
          const active = selectedLanguage === lang.id;
          return (
            <button
              key={lang.id}
              type="button"
              onClick={async () => {
                if (await setSelectedLanguage(lang.id)) showSaved(`Language changed to ${lang.primary}`);
              }}
              className={`flex w-full items-center justify-between px-4 py-3.5 text-left transition cursor-pointer ${
                active
                  ? 'rounded-[15px] bg-[#f2eefd] dark:bg-[#5f03ff]/20'
                  : 'hover:bg-black/[0.02] dark:hover:bg-white/5'
              }`}
            >
              <div>
                <p
                  className={`text-[14px] font-medium ${
                    active
                      ? 'font-semibold text-[#5f03ff] dark:text-[#b794ff]'
                      : 'text-black dark:text-white'
                  }`}
                >
                  {lang.primary}
                </p>
                <p className="text-[12px] text-[#737373] dark:text-slate-400">
                  {lang.secondary}
                </p>
              </div>
              {active && (
                <span className="text-[13px] font-semibold text-[#5f03ff] dark:text-[#b794ff]">
                  {t('common.selected', 'Selected')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="pt-2 text-[12px] text-[#737373] dark:text-slate-400">
        {t('settings.languageNote', 'This changes the app language, not the language of posts in your feed.')}
      </p>
    </div>
  );
}
