/**
 * @module pages/settings/SettingsLayoutView.tsx
 * User profile and settings view component (SettingsLayoutView).
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  User,
  KeyRound,
  TrendingUp,
  Users,
  UserPlus,
  FileText,
  HelpCircle,
  AlertCircle,
  BadgeCheck,
  Settings,
  Languages,
  Accessibility,
  ChevronRight,
  LogOut,
  Trash2,
} from 'lucide-react';
import { useAppTranslation } from '@/lib/i18n';
import { FIGMA_ICONS } from '@/constants/media';
import type { useProfileSettingsController } from '@/hooks/controllers/useProfileSettingsController';
import { BrandMark } from '@/components/common/BrandMark';
import { ConfirmDialog } from '@/components/common';
import { PHONE_BAR_BUTTON, PhoneTopBar } from '@/components/common/PhoneTopBar';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { formatDate, errorMessage } from '@/utils/apiShapes';
import { UnreadDot } from '@/components/notifications/UnreadDot';
import { SettingsPanels } from './SettingsPanels';

function SettingIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `h-5 w-5 shrink-0 ${active ? 'text-[#5f03ff] dark:text-[#b794ff]' : ''}`;
  switch (name) {
    case 'user':
      return <User className={cls} />;
    case 'key':
      return <KeyRound className={cls} />;
    case 'bell':
      return <TrendingUp className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'user-plus':
      return <UserPlus className={cls} />;
    case 'help-circle':
      return <FileText className={cls} />;
    case 'life-buoy':
      return <HelpCircle className={cls} />;
    case 'info':
      return <AlertCircle className={cls} />;
    case 'badge-check':
      return <BadgeCheck className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    case 'languages':
      return <Languages className={cls} />;
    default:
      return <Accessibility className={cls} />;
  }
}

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
  const openItem = ctrl.settingsGroups.flatMap((group) => group.items).find((item) => item.id === ctrl.settingsSection);
  const isDetailOpen = ctrl.mobileSettingsDetailOpen && Boolean(openItem);
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f2f2f2_45px,#f7f7f7_82px,#fbfbfb_140px,#fff_200px)] bg-white text-black dark:bg-none transition-colors dark:bg-[#0b0f1a] dark:text-slate-100">
      <PhoneTopBar
        title={isDetailOpen && openItem ? t(`settings.${openItem.id}`, openItem.label) : ctrl.userProfile.name}
        image={isDetailOpen ? undefined : ctrl.userProfile.avatar}
        onBack={() => (ctrl.mobileSettingsDetailOpen ? ctrl.setMobileSettingsDetailOpen(false) : onBackToApp())}
        action={
          <button
            type="button"
            onClick={onBackToApp}
            aria-label="Back to app notifications"
            className={PHONE_BAR_BUTTON}
          >
            <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[20px] w-[18px]" />
            <UnreadDot className="absolute top-[10px] right-[12px]" />
          </button>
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
          className={`w-full md:w-[238px] shrink-0 border-r [border-image:linear-gradient(to_bottom,transparent,rgba(128,128,128,0.25)_90px)_1] py-4 md:min-h-[calc(100vh-82px)] md:pt-[30px] [@media(min-width:1024px)_and_(min-height:1000px)]:pt-[93px] ${
            ctrl.mobileSettingsDetailOpen ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="space-y-4">
            {ctrl.settingsGroups.map((group, groupIdx) => (
              <div
                key={group.id}
                className={
                  groupIdx > 0
                    ? 'border-t border-dashed border-[#bdbdbd] pt-[23px] dark:border-white/15'
                    : ''
                }
              >
                <p
                  className={`mb-3 px-[21px] text-[15px] leading-[21px] font-semibold tracking-[-0.4px] text-black dark:text-[#f8fafc] ${
                    group.hideDesktopTitle ? 'md:hidden' : ''
                  }`}
                >
                  {group.title}
                </p>

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = ctrl.settingsSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          ctrl.setSettingsSection(item.id);
                          ctrl.setMobileSettingsDetailOpen(true);
                        }}
                        className={`relative flex w-full items-center h-[44px] justify-between px-[21px] text-left text-[14px] leading-tight md:pr-1.5 tracking-[-0.3px] transition cursor-pointer ${
                          active
                            ? 'font-medium text-[#5f03ff] dark:text-[#b794ff]'
                            : 'text-[#808080] hover:bg-black/[0.03] dark:text-[#9ca3af] dark:hover:bg-white/5'
                        }`}
                      >
                        {active && (
                          <span className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-[39px] w-[4px] rounded-r-full bg-[#5f03ff]" />
                        )}
                        <span className="flex items-center gap-[22px]">
                          <span className="inline-flex w-[22px] shrink-0 items-center justify-center text-black dark:text-[#f8fafc]">
                            <SettingIcon name={item.icon} active={active} />
                          </span>
                          <span>{t(`settings.${item.id}`, item.label)}</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 md:hidden text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-2 border-t border-dashed border-[#d9d9d9] px-5 pt-4 dark:border-white/15">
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
              onClick={() =>
                ctrl.deletionScheduledAt ? void ctrl.cancelAccountDeletion() : setDeleteDialogOpen(true)
              }
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#e11d48] transition hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>{ctrl.deletionScheduledAt ? 'Cancel Account Deletion' : 'Delete Account'}</span>
            </button>
          </div>
          {ctrl.deletionScheduledAt && (
            <p className="mt-3 px-5 text-[12px] text-[#e11d48]">
              Your account will be deleted on {formatDate(ctrl.deletionScheduledAt)}.
            </p>
          )}
          <p className="mt-6 px-5 text-[11px] text-slate-400">Version V.01</p>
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
          } ${isDetailOpen ? 'max-md:[&_h1]:sr-only' : ''}`}
        >
          <SettingsPanels
            ctrl={ctrl}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onOpenProfile={onOpenProfile}
          />
        </main>
      </div>
    </div>
  );
}
