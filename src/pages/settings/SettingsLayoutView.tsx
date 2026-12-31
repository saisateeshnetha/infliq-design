/**
 * @module pages/settings/SettingsLayoutView.tsx
 * User profile and settings view component (SettingsLayoutView).
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { EllipsisVertical, FileText, LogOut, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { useAppTranslation } from '@/lib/i18n';
import { FIGMA_ICONS } from '@/constants/media';
import type { useProfileSettingsController } from '@/hooks/controllers/useProfileSettingsController';
import { BrandMark } from '@/components/common/BrandMark';
import { ConfirmDialog } from '@/components/common';
import { PHONE_BAR_BUTTON, PhoneTopBar } from '@/components/common/PhoneTopBar';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { errorMessage } from '@/utils/apiShapes';
import { UnreadDot } from '@/components/notifications/UnreadDot';
import { SettingsPanels } from './SettingsPanels';

const SETTING_ICONS: Record<string, string> = {
  'personal-info': FIGMA_ICONS.settingsUser,
  'password-security': FIGMA_ICONS.settingsKey,
  'notifications-pref': FIGMA_ICONS.settingsBell,
  'friends-social': FIGMA_ICONS.settingsUsers,
  'following-list': FIGMA_ICONS.settingsUserPlus,
  faq: FIGMA_ICONS.settingsFaq,
  help: FIGMA_ICONS.settingsHelp,
  about: FIGMA_ICONS.settingsAbout,
  verified: FIGMA_ICONS.settingsVerified,
  tools: FIGMA_ICONS.settingsTools,
  language: FIGMA_ICONS.settingsLanguage,
  accessibility: FIGMA_ICONS.settingsAccessibility,
};

function SettingIcon({ id }: { id: string }) {
  const src = SETTING_ICONS[id];
  if (src) return <FigmaIcon src={src} mode="mask" className="h-[21px] w-[22px]" />;
  const Icon = id === 'privacy' ? ShieldCheck : FileText;
  return <Icon className="h-5 w-5 shrink-0" />;
}

/** Web spacing of the sidebar groups after the first, as in the design. */
const UNDER_ABOUT = ['terms', 'privacy'];
const GROUP_SPACE = [
  '',
  'md:mt-[26px] md:pt-6 md:[&>p]:mb-[25px]',
  'md:-mt-px md:pt-[15px] md:[&>p]:mb-[7px] md:[&_button+button]:mt-2',
  'md:pt-7 md:[&>p]:mb-2',
];

interface SettingsLayoutViewProps {
  ctrl: ReturnType<typeof useProfileSettingsController>;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToApp: () => void;
  onOpenProfile?: (userId: string, handle?: string) => void;
  onLogout?: () => void;
}

export function SettingsLayoutView({
  ctrl,
  isDark,
  onToggleTheme,
  onBackToApp,
  onOpenProfile,
  onLogout,
}: SettingsLayoutViewProps) {
  const { t } = useAppTranslation();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false);
  const openGroup = ctrl.settingsGroups.find((group) => group.items.some((item) => item.id === ctrl.settingsSection));
  const openItem = ctrl.settingsGroups.flatMap((group) => group.items).find((item) => item.id === ctrl.settingsSection);
  const isDetailOpen = ctrl.mobileSettingsDetailOpen && Boolean(openItem);
  const accountActions = (
    <>
      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-black transition hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          setPhoneMenuOpen(false);
          if (ctrl.deletionScheduledAt) void ctrl.cancelAccountDeletion();
          else setDeleteDialogOpen(true);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#e11d48] transition hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
      >
        <Trash2 className="h-4 w-4" />
        <span>{ctrl.deletionScheduledAt ? 'Cancel Account Deletion' : 'Delete Account'}</span>
      </button>
    </>
  );
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f2f2f2_45px,#f7f7f7_82px,#fbfbfb_140px,#fff_200px)] max-md:bg-none bg-white text-black dark:bg-none transition-colors dark:bg-[#0b0f1a] dark:text-slate-100">
      <PhoneTopBar
        title={isDetailOpen && openItem ? t(`settings.${openItem.id}`, openItem.label) : ctrl.userProfile.name}
        image={isDetailOpen ? undefined : ctrl.userProfile.avatar}
        onBack={() => (ctrl.mobileSettingsDetailOpen ? ctrl.setMobileSettingsDetailOpen(false) : onBackToApp())}
        soft={isDetailOpen}
        action={
          isDetailOpen ? undefined : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setPhoneMenuOpen((open) => !open)}
                aria-label="Account options"
                aria-expanded={phoneMenuOpen}
                className={PHONE_BAR_BUTTON}
              >
                <EllipsisVertical className="h-6 w-6" />
              </button>
              {phoneMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setPhoneMenuOpen(false)}
                    className="fixed inset-0 z-10 cursor-default"
                  />
                  <div className="absolute top-[54px] right-0 z-20 w-60 rounded-[18px] border border-black/5 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#111827]">
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-black transition hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                    >
                      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                      <span>{isDark ? t('common.lightMode', 'Light mode') : t('common.darkMode', 'Dark mode')}</span>
                    </button>
                    {accountActions}
                  </div>
                </>
              )}
            </div>
          )
        }
      />
      {/* Top Bar matching Settings Figma screens */}
      <header className="sticky top-0 z-30 hidden md:block bg-[linear-gradient(180deg,#f2f2f2_45px,#f7f7f7_82px)] dark:bg-[#0b0f1a] dark:bg-none">
      <div className="mx-auto flex h-[82px] max-w-[1728px] items-center justify-between gap-2 px-4 pt-[10px] sm:px-[22px]">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBackToApp} aria-label="INFLIQ home" className="cursor-pointer">
            <BrandMark variant="header" isDark={isDark} />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={onBackToApp}
            aria-label="Back to app notifications"
            className="relative inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-[#dfdfdf] text-black dark:bg-transparent dark:text-[#f8fafc] cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[20px] w-[18px]" />
            <UnreadDot className="absolute top-[9px] right-[10px]" />
          </button>
          <button type="button" onClick={onBackToApp} aria-label="Back to app" className="cursor-pointer">
            <img
              src={ctrl.userProfile.avatar}
              alt={ctrl.userProfile.name}
              className="h-[43px] w-[43px] shrink-0 rounded-full object-cover"
            />
          </button>
        </div>
      </div>
      </header>

      <div className="mx-auto flex max-w-[1728px]">
        {/* Left Settings Sidebar matching 238px Figma width & flush left purple indicator bar */}
        <aside
          className={`w-full md:w-[238px] shrink-0 border-r [border-image:linear-gradient(to_bottom,transparent,rgba(128,128,128,0.25)_90px)_1] py-4 md:min-h-[calc(100vh-82px)] md:dark:bg-linear-to-b md:dark:from-[#0b0f1a] md:dark:to-[#0f172a] md:pt-[30px] [@media(min-width:1024px)_and_(min-height:1000px)]:pt-[96px] ${
            ctrl.mobileSettingsDetailOpen ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="space-y-4 max-md:space-y-3">
            {ctrl.settingsGroups.map((group, groupIdx) => (
              <div
                key={group.id}
                className={
                  groupIdx > 0
                    ? 'border-t border-dashed border-[#bdbdbd] pt-[23px] max-md:mx-[21px] max-md:pt-4 max-md:[&_p]:px-0 max-md:[&_button]:px-0 dark:border-white/15 ' +
                      GROUP_SPACE[groupIdx]
                    : ''
                }
              >
                <p
                  className={`mb-3 px-[21px] text-[15px] leading-[21px] max-md:mb-2 max-md:text-[14px] font-semibold tracking-[-0.4px] text-black dark:text-[#f8fafc] ${
                    group.hideDesktopTitle ? 'md:hidden' : ''
                  }`}
                >
                  {group.title}
                </p>

                <div className="space-y-1">
                  {group.items.filter((item) => !UNDER_ABOUT.includes(item.id)).map((item) => {
                    const active = ctrl.settingsSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          ctrl.setSettingsSection(item.id);
                          ctrl.setMobileSettingsDetailOpen(true);
                        }}
                        className={`relative flex w-full items-center h-[44px] max-md:h-[39px] justify-between px-[21px] text-left text-[14px] leading-tight md:pr-1.5 tracking-[-0.3px] transition cursor-pointer ${
                          active
                            ? 'font-medium text-[#5f03ff] max-md:text-black dark:text-[#b794ff] max-md:dark:text-[#f8fafc]'
                            : 'text-[#808080] hover:bg-black/[0.03] max-md:font-medium max-md:text-black dark:text-[#9ca3af] dark:hover:bg-white/5 max-md:dark:text-[#f8fafc]'
                        }`}
                      >
                        {active && (
                          <span className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-[39px] w-[4px] rounded-r-full bg-[#5f03ff]" />
                        )}
                        <span className="flex items-center gap-[22px] max-md:gap-3">
                          <span
                            className={`inline-flex w-[22px] shrink-0 items-center justify-center ${
                              active
                                ? 'text-[#5f03ff] max-md:text-[#200e32] dark:text-[#b794ff]'
                                : 'text-[#200e32] dark:text-[#c4b5fd]'
                            }`}
                          >
                            <SettingIcon id={item.id} />
                          </span>
                          <span>{t(`settings.${item.id}`, item.label)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 px-5 text-[11px] text-slate-400 md:hidden max-md:mx-[21px] max-md:mt-3 max-md:border-t max-md:border-dashed max-md:border-[#bdbdbd] max-md:pt-4 max-md:text-center max-md:text-[14px] max-md:font-medium max-md:text-black max-md:dark:border-white/15 max-md:dark:text-white">Version V.01</p>
        </aside>

        <ConfirmDialog
          open={deleteDialogOpen}
          title="Delete Account"
          description="Your account will be scheduled for permanent deletion after a 30-day grace period. You can cancel anytime before then by signing back in."
          confirmLabel="Schedule Deletion"
          onCancel={() => setDeleteDialogOpen(false)}
          onConfirm={async () => {
            setDeleteDialogOpen(false);
            try {
              await ctrl.deleteAccount('User requested deletion').unwrap();
              toast.success('Account deletion scheduled (30-day grace period)');
              onLogout?.();
            } catch (error) {
              toast.error(errorMessage(error, 'Unable to schedule account deletion'));
            }
          }}
        />

        {/* Right Detail Panel */}
        <main
          className={`min-w-0 flex-1 px-6 py-8 max-md:py-6 md:px-14 md:pt-6 [@media(min-width:1024px)_and_(min-height:1000px)]:pt-[68px] lg:pr-10 lg:pl-[88px] ${
            ctrl.mobileSettingsDetailOpen ? 'block' : 'hidden md:block'
          } settings-detail max-md:pt-5`}
        >
          <div className="mb-5 flex items-center justify-between gap-3 text-[12px] leading-4 font-medium text-[#595959] md:hidden dark:text-slate-400">
            <span>{openGroup?.title}</span>
            <span className="flex min-w-0 items-center gap-2 text-black dark:text-white">
              <img src={ctrl.userProfile.avatar} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
              <span className="truncate">{ctrl.userProfile.name}</span>
            </span>
          </div>
          <SettingsPanels
            ctrl={ctrl}
            isDark={isDark}
            onOpenProfile={onOpenProfile}
            onDeleteAccount={() => setDeleteDialogOpen(true)}
          />
        </main>
      </div>
    </div>
  );
}
