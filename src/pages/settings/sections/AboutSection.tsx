/**
 * @module pages/settings/sections/AboutSection.tsx
 * About INFLIQ and its policies.
 */
import { BrandMark } from '@/components/common/BrandMark';
import { FOOTNOTE, GROUP_TITLE, NavRow, SettingsHead } from '@/pages/settings/components/SettingsRows';
import { aboutPolicies, policyPage } from '@/pages/settings/settingsContent';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function AboutSection({ panel }: { panel: SettingsPanelState }) {
  const { aboutDocModal, setAboutDocModal, settingsContent, isDark, setSettingsSection } = panel;

  return (
    <div className="[--nav-top:4px] [--nav-bottom:12px]">
      <SettingsHead title="About INFLIQ" text="Learn about our community and the policies that help keep it safe." />

      <div className="mt-[31px] flex min-h-[180px] flex-wrap items-start gap-x-14 gap-y-4 rounded-[15px] bg-[#f2eefd] p-8 dark:bg-[#111827]">
        <BrandMark variant="header" isDark={isDark} />
        <div className="min-w-[240px] flex-1">
          <p className={GROUP_TITLE}>{String(settingsContent?.about?.headline || 'A place to connect and create.')}</p>
          <p className="mt-4 text-[14px] leading-6 text-[#595959] dark:text-slate-300">
            {String(
              settingsContent?.about?.description ||
                'Share what inspires you, discover new perspectives and connect with the communities that matter to you.'
            )}
          </p>
        </div>
      </div>

      <h2 className={`mt-10 mb-5 ${GROUP_TITLE}`}>Community and policies</h2>
      {aboutPolicies(settingsContent?.policies).map(([title, subtitle, body]) => {
        const expanded = aboutDocModal?.title === title;
        return (
          <div key={title}>
            <NavRow
              title={title}
              subtitle={subtitle}
              expanded={expanded}
              onClick={() => setAboutDocModal(expanded ? null : { title, body })}
            />
            {expanded && (
              <div className="py-4 text-[14px] leading-6 text-[#595959] dark:text-slate-300">
                <p>{body}</p>
                {policyPage(title) && (
                  <button
                    type="button"
                    onClick={() => setSettingsSection(policyPage(title) as string)}
                    className="mt-2 block font-medium text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
                  >
                    Read the full page
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <p className={`mt-[35px] md:mt-[31px] ${FOOTNOTE}`}>INFLIQ for web</p>
    </div>
  );
}
