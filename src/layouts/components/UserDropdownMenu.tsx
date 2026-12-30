/**
 * @module layouts/components/UserDropdownMenu.tsx
 * Shared application shell and layout component (UserDropdownMenu).
 */
import { Moon, Sun, User } from 'lucide-react';
import { useAppTranslation } from '@/lib/i18n';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';

interface UserDropdownMenuProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenProfile?: () => void;
  onOpenSettings: (section?: string) => void;
  onSignOut: () => void;
}

export function UserDropdownMenu({
  isDark,
  onToggleTheme,
  onOpenProfile,
  onOpenSettings,
  onSignOut,
}: UserDropdownMenuProps) {
  const { t } = useAppTranslation();
  const items = [
    ...(onOpenProfile
      ? [
          {
            label: t('common.myProfile', 'My Profile'),
            icon: '',
            lucide: User,
            onClick: onOpenProfile,
          },
        ]
      : []),
    {
      label: t('common.settingsPrivacy', 'Settings / Privacy'),
      icon: FIGMA_ICONS.dropdownSettings,
      onClick: () => onOpenSettings('personal-info'),
    },
    {
      label: t('common.helpSupport', 'Help & Support'),
      icon: FIGMA_ICONS.dropdownHelp,
      onClick: () => onOpenSettings('help'),
    },
    {
      label: t('common.accessibility', 'Accessibility'),
      icon: FIGMA_ICONS.dropdownAccessibility,
      onClick: () => onOpenSettings('accessibility'),
    },
    {
      label: isDark ? t('common.lightMode', 'Light mode') : t('common.darkMode', 'Dark mode'),
      icon: '',
      lucide: isDark ? Sun : Moon,
      onClick: onToggleTheme,
    },
    {
      label: t('common.signOut', 'Sign out'),
      icon: FIGMA_ICONS.dropdownSignout,
      onClick: onSignOut,
    },
  ];

  return (
    <div
      role="menu"
      className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-[54px] z-50 w-[min(239px,calc(100vw-24px))] rounded-[15px] bg-white p-3.5 shadow-[0px_4px_18px_rgba(0,0,0,0.22)] dark:border dark:border-white/10 dark:bg-[#111827]"
    >
      <div className="space-y-1">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={item.onClick}
            className="flex w-full items-center gap-3.5 rounded-[10px] px-3 py-3 text-left text-[15px] font-normal text-black transition hover:bg-black/5 dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            {'lucide' in item && item.lucide ? (
              <item.lucide className="h-[22px] w-[22px] text-[#200e32] dark:text-slate-200" />
            ) : (
              <FigmaIcon src={item.icon} mode="mask" className="h-[22px] w-[22px] text-[#200e32] dark:text-slate-200" />
            )}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
