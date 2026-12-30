/**
 * @module pages/settings/sections/AboutSection.tsx
 * About INFLIQ and its policies.
 */
import wordmarkDark from '@/assets/logo-wordmark-dark.svg';
import wordmarkLight from '@/assets/logo-wordmark-light.svg';
import { BrandMark } from '@/components/common/BrandMark';
import { SettingsHead, NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function AboutSection({ panel }: { panel: SettingsPanelState }) {
  const {
    aboutDocModal,
    setAboutDocModal,
    settingsContent,
    isDark,
  } = panel;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-2.5 py-6 text-center text-[#595959] md:hidden dark:text-slate-400">
        <img src={isDark ? wordmarkLight : wordmarkDark} alt="INFLIQ" className="h-[33px] w-[128px]" />
        <p className="text-[14px] leading-6">Real people. Meaningful connections.</p>
        <p className="text-[12px] leading-4 font-medium">Version V.01</p>
      </div>
      <SettingsHead
        title="About INFLIQ"
        text="Learn about our community and the policies that help keep it safe."
        phoneTitle="A place to be yourself"
        phoneText="INFLIQ brings people, ideas and communities together. Share what inspires you and connect over what you love."
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-6 max-md:hidden rounded-[18px] bg-[#f2eefd] p-7 dark:bg-[#5f03ff]/15">
        <div className="shrink-0">
          <BrandMark variant="header" isDark={isDark} />
        </div>
        <div>
          <p className="text-[17px] font-bold text-black dark:text-white">
            {String(settingsContent?.about?.headline || 'A place to connect and create.')}
          </p>
          <p className="mt-1.5 text-[13px] text-[#666666] dark:text-slate-300">
            {String(
              settingsContent?.about?.description ||
                'Share what inspires you, discover new perspectives and connect with the communities that matter to you.'
            )}
          </p>
        </div>
      </div>

      <h2 className="text-[16px] font-bold text-black dark:text-white">
        Community and policies
      </h2>

      <div>
        {(Array.isArray(settingsContent?.policies) && settingsContent.policies.length > 0
          ? settingsContent.policies.map((p) => [
              String(p.title || ''),
              String(p.subtitle || ''),
              String(p.content || ''),
            ])
          : [
          [
            'Community Guidelines',
            'How we build a respectful and welcoming community',
            'Treat everyone on INFLIQ with respect. Harassment, hate speech, impersonation, spam, and non-consensual content are prohibited and may result in content removal or account suspension.',
          ],
          [
            'Terms of Use',
            'The terms that apply when you use INFLIQ',
            'By using INFLIQ, you confirm you are at least 13 years old, own or have permission to share the media you upload, and agree to abide by our safety, copyright, and acceptable-use rules.',
          ],
          [
            'Privacy Policy',
            'How your information is collected, used and protected',
            'INFLIQ collects only the account, profile, and content data needed to operate your feed, messaging, and live features. We encrypt credentials, never sell personal data, and provide full data export and deletion controls in Settings.',
          ],
          [
            'Cookies and similar technologies',
            'Learn about cookies and manage your preferences',
            'Essential session storage keeps you signed in securely and remembers your theme and language preferences.',
          ],
          [
            'Open-source licenses',
            'Acknowledgments and third-party software licenses',
            'INFLIQ is built with React, Redux Toolkit, RTK Query, Tailwind CSS, Socket.IO, LiveKit, i18next, and Lucide Icons under MIT / Apache-2.0 open-source licenses.',
          ],
        ]
        ).map(([t, s, body]) => (
          <NavRow
            key={t}
            title={t}
            subtitle={s}
            expanded={aboutDocModal?.title === t}
            onClick={() =>
              setAboutDocModal((prev) =>
                prev?.title === t
                  ? null
                  : {
                      title: t,
                      body,
                    }
              )
            }
          />
        ))}
      </div>

      {aboutDocModal && (
        <div className="rounded-[16px] border border-black/10 bg-[#fafafa] p-5 dark:border-white/10 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold text-black dark:text-white">{aboutDocModal.title}</p>
            <button
              type="button"
              onClick={() => setAboutDocModal(null)}
              className="text-xs font-semibold text-[#5f03ff] dark:text-[#b794ff] cursor-pointer"
            >
              Close
            </button>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#555] dark:text-slate-300">
            {aboutDocModal.body}
          </p>
        </div>
      )}

      <p className="pt-2 text-[12px] text-[#737373] dark:text-slate-400">INFLIQ for web</p>
    </div>
  );
}
