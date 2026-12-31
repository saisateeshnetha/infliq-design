/**
 * @module layouts/AppShellView.tsx
 * Page frame of the signed-in app: top bar, side menu, phone tab bar and right rail.
 */
import { useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { MessageCircle, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { useAppTranslation } from '@/lib/i18n';
import { PRIMARY_NAV_ITEMS, MOBILE_TAB_ITEMS, ROUTES } from '@/constants/navigation';
import { FIGMA_ICONS } from '@/constants/media';
import { useAppSelector } from '@/store/hooks';
import type { ChatThread, FeedPost, NotificationItem, RouteId } from '@/types';
import { ComingSoonBadge } from '@/components/common';
import { isRealtimeEnabled } from '@/services/realtimeChatService';
import { BrandMark } from '@/components/common/BrandMark';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { GlobalSearchResults } from './components/GlobalSearchResults';
import { NotificationsPopover } from './components/NotificationsPopover';
import { UserDropdownMenu } from './components/UserDropdownMenu';
import { NavIcon } from './components/NavIcon';

/** Pages that draw their own top bar on a phone. */
const PAGES_WITH_OWN_PHONE_BAR = new Set<RouteId>([ROUTES.PROFILE, ROUTES.MESSAGES, ROUTES.NOTIFICATIONS]);

interface AppShellViewProps {
  route: RouteId;
  /** False on pages that belong to no menu item, such as another person's profile. */
  highlightNav?: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (route: RouteId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCreate: () => void;
  chats: ChatThread[];
  onOpenChatThread: (chatId: string) => void;
  showMessagesRail?: boolean;
  /** Shorts fill the whole phone screen: no top bar, and a dark see-through tab bar. */
  isShortsMode?: boolean;
  isVisionMode?: boolean;
  /** An open chat or call uses the whole phone screen. */
  hidePhoneTabBar?: boolean;
  isVisionWatching?: boolean;
  onVisionBack?: () => void;
  hideLeftNav?: boolean;
  rightRail?: ReactNode;
  showNotifPopover: boolean;
  onToggleNotifPopover: () => void;
  showUserMenu: boolean;
  onToggleUserMenu: () => void;
  onCloseMenus: () => void;
  notifications: NotificationItem[];
  unreadNotificationsCount?: number;
  onAcceptNotification: (id: string) => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onOpenSettings: (section?: string) => void;
  onSignOut: () => void;
  onOpenProfile: (userId: string, username?: string) => void;
  onOpenPost: (post: FeedPost) => void;
  onOpenPostById?: (postId: string) => void;
  onOpenCommunity: (name: string) => void;
  children: ReactNode;
}

export function AppShellView({
  route,
  highlightNav = true,
  isDark,
  onToggleTheme,
  onNavigate,
  searchQuery,
  onSearchChange,
  onOpenCreate,
  chats,
  onOpenChatThread,
  showMessagesRail = true,
  isShortsMode = false,
  isVisionMode = false,
  hidePhoneTabBar = false,
  isVisionWatching = false,
  onVisionBack,
  hideLeftNav = false,
  rightRail = null,
  showNotifPopover,
  onToggleNotifPopover,
  showUserMenu,
  onToggleUserMenu,
  onCloseMenus,
  notifications,
  unreadNotificationsCount,
  onAcceptNotification,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onOpenSettings,
  onSignOut,
  onOpenProfile,
  onOpenPost,
  onOpenPostById,
  onOpenCommunity,
  children,
}: AppShellViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const { t } = useAppTranslation();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxProps = {
    onFocus: () => setSearchOpen(true),
    onBlur: (e: FocusEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false);
    },
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Escape') setSearchOpen(false);
    },
    onInput: () => setSearchOpen(true),
  };
  const finishSearch = () => {
    setSearchOpen(false);
    setMobileSearchOpen(false);
    onSearchChange('');
  };
  const searchResults = (searchOpen || mobileSearchOpen) && (
    <GlobalSearchResults
      query={searchQuery}
      onOpenProfile={(id, name) => {
        finishSearch();
        onOpenProfile(id, name);
      }}
      onOpenPost={(post) => {
        finishSearch();
        onOpenPost(post);
      }}
      onOpenCommunity={(name) => {
        finishSearch();
        onOpenCommunity(name);
      }}
    />
  );
  const unreadTotal = unreadNotificationsCount ?? notifications.length;
  return (
    <div className="min-h-screen bg-white text-black transition-colors dark:bg-[#0b0f1a] dark:text-[#f8fafc]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#5f03ff] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Figma top wash: grey header band fading to white by 200px */}
      {!isVisionMode && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[200px] bg-[linear-gradient(180deg,#f2f2f2_45px,#f7f7f7_82px,#fbfbfb_140px,#fff_200px)] dark:bg-none" />
      )}

      {/* ================= DESKTOP & TABLET TOP HEADER ================= */}
      <header
        className={`sticky top-0 z-40 hidden md:block dark:bg-[#0b0f1a] ${
          isVisionMode ? 'bg-white' : 'bg-[linear-gradient(180deg,#f2f2f2_45px,#f7f7f7_82px)] dark:bg-none'
        }`}
      >
      <div className="mx-auto flex h-[82px] max-w-[1728px] items-center justify-between gap-4 px-[22px] pt-[10px] xl:gap-0">
        <div
          className={`flex items-center gap-6 ${
            isVisionMode ? 'xl:w-[calc(27.78%-10px)]' : 'xl:w-[calc(28.01%-10px)]'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate(ROUTES.FEED)}
            aria-label="INFLIQ home"
            className="cursor-pointer text-left"
          >
            <BrandMark variant="header" isDark={isDark} />
          </button>

          {isVisionWatching && (
            <button
              type="button"
              onClick={onVisionBack}
              aria-label="Back to Vision browse"
              className="ml-8 inline-flex h-[45px] w-[45px] items-center justify-center rounded-full bg-[#ececec] text-black transition hover:bg-black/10 dark:bg-[#1e293b] dark:text-white cursor-pointer"
            >
              <FigmaIcon src={FIGMA_ICONS.visionChevronBack} mode="mask" className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Center Search + New Post / Upload Video */}
        <div
          className={`flex flex-1 items-center gap-4 ${
            isVisionMode ? 'xl:justify-between xl:pr-9' : 'xl:w-[calc(44.04%+19px)] xl:flex-none xl:gap-[26px]'
          }`}
        >
          <div
            {...searchBoxProps}
            className={`relative flex flex-1 ${isVisionMode ? 'xl:max-w-[680px]' : ''}`}
          >
          <label
            className={`flex flex-1 items-center gap-3 bg-white px-[14px] focus-within:border-[#5f03ff] dark:bg-[#1e293b] ${
              isVisionMode
                ? 'h-[52px] rounded-[15px] border border-[#d0d5dd] dark:border-[#374151]'
                : 'h-[43px] rounded-[10px] border border-[#c8c8c8] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:border-[#374151]'
            }`}
          >
            <FigmaIcon
              src={FIGMA_ICONS.searchBold}
              mode="mask"
              className="h-[19px] w-[19px] text-[#494949] dark:text-[#f8fafc]"
            />
            <input
              type="text"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isVisionMode ? 'Search videos, creators and more' : 'Search'}
              className="w-full bg-transparent text-[14px] font-light text-black outline-none placeholder:text-[#787878] dark:text-slate-100 dark:placeholder:text-slate-400"
            />
            {searchQuery && (
              <>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="text-xs font-semibold text-slate-400 hover:text-black dark:hover:text-white cursor-pointer"
                >
                  ×
                </button>
              </>
            )}
            {isVisionMode && (
              <FigmaIcon
                src={FIGMA_ICONS.filterLines}
                mode="mask"
                className="h-[18px] w-[18px] text-[#475467] dark:text-slate-300"
              />
            )}
          </label>
          {searchResults}
          </div>

          <button
            type="button"
            onClick={onOpenCreate}
            className={`inline-flex shrink-0 items-center justify-center gap-2 bg-black font-medium text-white transition hover:bg-neutral-800 dark:bg-[#5f03ff] dark:hover:bg-[#4900cc] cursor-pointer ${
              isVisionMode
                ? 'h-[44px] w-[156px] rounded-[15px] text-[16px]'
                : 'h-[43px] w-[132px] rounded-[10px] text-[16px]'
            }`}
          >
            <FigmaIcon src={FIGMA_ICONS.plusSolid} mode="mask" className="h-[24px] w-[24px] text-white" />
            <span>{isVisionMode ? t('nav.uploadVideo', 'Upload video') : t('common.newPost', 'New post')}</span>
          </button>
        </div>

        {/* Right Controls: Notifications + Avatar (theme lives in the account menu) */}
        <div className="relative flex items-center justify-end gap-4 xl:ml-auto">
          <button
            type="button"
            onClick={onToggleNotifPopover}
            aria-label={unreadTotal > 0 ? `Notifications, ${unreadTotal} unread` : 'Notifications'}
            className="relative inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-[#dfdfdf] text-black transition hover:bg-[#d4d4d4] dark:bg-transparent dark:text-[#f8fafc] dark:hover:bg-[#1e293b] cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[20px] w-[18px]" />
            {unreadTotal > 0 && (
              <span className="absolute top-[9px] right-[11px] h-[6px] w-[6px] rounded-full bg-[#ff049f]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleUserMenu}
            aria-label="Account menu"
            className="h-[43px] w-[43px] overflow-hidden rounded-full bg-[#f2eefd] ring-2 ring-transparent transition hover:ring-[#5f03ff] cursor-pointer"
          >
            <img
              src={authUser?.avatar || defaultAvatar}
              alt={authUser?.name || authUser?.username || 'Account'}
              className="h-full w-full object-cover"
            />
          </button>

          {showNotifPopover && (
            <NotificationsPopover
              notifications={notifications}
              unreadCount={unreadNotificationsCount}
              onAccept={onAcceptNotification}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onOpenProfile={onOpenProfile}
              onOpenPost={onOpenPostById}
              onViewAll={() => onNavigate(ROUTES.NOTIFICATIONS)}
              onClose={onCloseMenus}
            />
          )}

          {showUserMenu && (
            <UserDropdownMenu
              isDark={isDark}
              onToggleTheme={onToggleTheme}
              onOpenProfile={() => {
                onCloseMenus();
                onNavigate(ROUTES.PROFILE);
              }}
              onOpenSettings={onOpenSettings}
              onSignOut={onSignOut}
            />
          )}
        </div>
      </div>
      </header>

      {/* ================= MOBILE TOP HEADER ================= */}
      <header
        className={`sticky top-0 z-40 md:hidden bg-linear-to-b from-[#e9e9e9] to-white dark:from-[#111827] dark:to-[#0b0f1a] ${
          PAGES_WITH_OWN_PHONE_BAR.has(route) ? 'hidden' : isShortsMode || isVisionMode ? 'max-sm:hidden' : ''
        }`}
      >
        <div className="flex h-[72px] items-center justify-between px-[23px]">
          <button
            type="button"
            onClick={() => onNavigate(ROUTES.MESSAGES)}
            aria-label="Messages"
            className="relative inline-flex h-[47px] w-[47px] items-center justify-center rounded-full bg-[#d5d5d5] text-black dark:bg-[#1e293b] dark:text-slate-100 cursor-pointer"
          >
            <MessageCircle className="h-5 w-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate(ROUTES.FEED)}
            className="text-[25px] font-extrabold tracking-tight text-black dark:text-white cursor-pointer"
          >
            INFLIQ
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((o) => !o)}
              aria-label="Search"
              className={`inline-flex h-[47px] w-[47px] items-center justify-center rounded-full transition cursor-pointer ${
                mobileSearchOpen
                  ? 'bg-[#5f03ff] text-white'
                  : 'bg-[#d5d5d5] text-black dark:bg-[#1e293b] dark:text-slate-100'
              }`}
            >
              <FigmaIcon src={FIGMA_ICONS.searchBold} mode="mask" className="h-5 w-5" />
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div
            {...searchBoxProps}
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            className="fixed inset-0 z-50 flex flex-col justify-end bg-white px-4 pt-[88px] pb-[calc(20px+env(safe-area-inset-bottom))] dark:bg-[#0b0f1a] [&>[role=region]]:static [&>[role=region]]:order-1 [&>[role=region]]:mb-auto [&>[role=region]]:max-h-none [&>[role=region]]:min-h-0 [&>[role=region]]:border-0 [&>[role=region]]:p-1 [&>[role=region]]:shadow-none [&>[role=region]]:dark:bg-transparent"
          >
            <button
              type="button"
              onClick={finishSearch}
              aria-label="Close search"
              className="absolute top-5 right-[23px] inline-flex h-[47px] w-[47px] items-center justify-center rounded-full bg-[#ececec] text-black dark:bg-[#1e293b] dark:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <label className="order-2 mt-3 flex h-[55px] shrink-0 items-center gap-2.5 rounded-[15px] border border-[#d0d5dd] bg-white px-4 focus-within:border-[#5f03ff] dark:border-[#33304a] dark:bg-[#1b192e]">
              <FigmaIcon
                src={FIGMA_ICONS.searchBold}
                mode="mask"
                className="h-5 w-5 text-[#494949] dark:text-slate-400"
              />
              <input
                type="text"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={isVisionMode ? 'Search videos, creators and more' : 'Search'}
                autoFocus
                className="w-full bg-transparent text-[16px] text-black outline-none placeholder:text-[#787878] dark:text-slate-100 dark:placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="text-xs font-semibold text-slate-400 hover:text-black dark:hover:text-white cursor-pointer"
                >
                  ×
                </button>
              )}
            </label>
            {searchResults}
          </div>
        )}
      </header>

      {/* ================= MAIN WORKSPACE BODY ================= */}
      <div
        className={`relative mx-auto flex max-w-[1728px] items-start ${
          isVisionMode ? 'md:border-t md:border-[#f0f0f0] dark:md:border-white/5' : ''
        }`}
      >
        {/* Left Navigation & Messages Rail (Desktop & Tablet) */}
        {!hideLeftNav && (
          <aside
            className={`no-scrollbar sticky top-[82px] hidden md:flex h-[calc(100dvh-82px)] shrink-0 overflow-y-auto flex-col justify-between pb-[21px] pl-3 ${
              isVisionMode
                ? 'w-[239px] pt-[25px] border-r border-[#f0f0f0] pr-3 dark:border-white/5'
                : 'w-[240px] pt-[26px] pr-3 lg:w-[290px] xl:w-[28.01%] xl:pr-[33px]'
            }`}
          >
            <div className="flex min-h-0 flex-1 flex-col">
              <nav className={`shrink-0 ${isVisionMode ? 'space-y-[12.5px]' : 'space-y-[14.5px]'}`} aria-label="Primary">
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const active = highlightNav && route === item.id;
                  const visionActive = active && isVisionMode;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => item.id !== 'create' && onNavigate(item.id)}
                      className={`${item.id === 'videos' ? 'relative xl:-top-[3.5px]' : ''} flex items-center gap-[22px] px-[9px] text-[16px] text-black transition dark:text-[#f8fafc] cursor-pointer ${
                        isVisionMode
                          ? 'h-[45px] w-[208px] rounded-[15px]'
                          : 'h-[43px] w-[163px] rounded-[9px]'
                      } ${
                        visionActive
                          ? 'bg-[#f8f5ff] font-bold !text-[#5f03ff] dark:bg-[#111827] dark:!text-[#a78bfa]'
                          : active
                            ? 'bg-[#d9d9d9]/40 font-bold dark:bg-[#131928]'
                            : 'font-medium hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <span className="inline-flex w-[22px] shrink-0 justify-center">
                        <NavIcon id={item.id} active={active} />
                      </span>
                      <span>{t(`nav.${item.id}`, item.label)}</span>
                    </button>
                  );
                })}
              </nav>

              {showMessagesRail && !isVisionMode && (
                <>
                  <div className="mt-5 mb-[23px] ml-[10px] border-t border-dashed border-[#bdbdbd] dark:border-[#1e293b]" />
                  <h3 className="mb-[18px] pl-2 text-[16px] leading-[21px] font-bold text-black dark:text-[#f8fafc]">
                    {t('nav.messages', 'Messages')}
                    {!isRealtimeEnabled() && <ComingSoonBadge className="ml-2 align-middle" />}
                  </h3>

                  <div className="no-scrollbar min-h-0 flex-1 space-y-[9px] overflow-y-auto">
                    {chats.length === 0 && (
                      <p className="pl-[9px] text-[13px] text-[#979797] dark:text-[#9ca3af]">No messages yet</p>
                    )}
                    {chats.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onOpenChatThread(c.id);
                          onNavigate(ROUTES.MESSAGES);
                        }}
                        className="flex h-[50px] w-full items-center justify-between gap-2 rounded-[10px] pl-[9px] text-left transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="relative shrink-0">
                            <img
                              src={c.avatar}
                              alt={c.name}
                              className="h-[38px] w-[38px] rounded-full object-cover"
                            />
                            {c.statusDot && (
                              <span
                                className={`absolute right-px bottom-px h-2 w-2 rounded-full border-[1.5px] border-white dark:border-[#0b0f1a] ${
                                  c.statusDot === 'red' ? 'bg-[#f53f60]' : 'bg-[#12b76a]'
                                }`}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[14px] leading-[18px] font-semibold text-black dark:text-[#f8fafc]">
                              {c.name}
                            </p>
                            <p className="truncate text-[12px] leading-4 font-medium text-[#979797] dark:text-[#9ca3af]">
                              {c.preview}
                            </p>
                          </div>
                        </div>
                        <span className="w-[62px] shrink-0 text-[12px] font-medium whitespace-nowrap text-[#979797] italic dark:text-[#9ca3af]">
                          {c.time}
                        </span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(ROUTES.MESSAGES)}
                    className="mt-3 ml-[9px] inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#d0d5dd] bg-[#f9fafb] text-[14px] font-semibold text-[#1d2939] shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition hover:border-[#5f03ff] hover:text-[#5f03ff] dark:border-[#374151] dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
                  >
                    <FigmaIcon src={FIGMA_ICONS.newChat} mode="mask" className="h-[17px] w-[17px]" />
                    <span>{t('nav.newChat', 'New Chat')}</span>
                  </button>
                </>
              )}
            </div>

            {isVisionMode && (
              <div className="pt-4 pb-3 pl-3 text-[12px] text-[#595959] dark:text-[#9ca3af]">
                <p>© 2026 INFLIQ</p>
                <p className="mt-2">
                  <a href="/privacy-policy" className="hover:text-[#5f03ff] dark:hover:text-[#a78bfa]">Privacy</a>
                  {' · '}
                  <a href="/terms" className="hover:text-[#5f03ff] dark:hover:text-[#a78bfa]">Terms</a>
                  {' · Help'}
                </p>
              </div>
            )}
          </aside>
        )}

        {/* Center Main Content */}
        <main
          id="main-content"
          className={`min-w-0 flex-1 ${rightRail ? 'xl:w-[44.04%] xl:flex-none' : ''} ${
            hidePhoneTabBar ? '' : route === ROUTES.MESSAGES ? 'pb-16 md:pb-0' : 'pb-24 md:pb-8'
          }`}
        >
          {children}
        </main>

        {/* Optional Desktop Right Rail */}
        {rightRail}
      </div>

      {/* ================= MOBILE BOTTOM GLASS TAB BAR ================= */}
      <nav
        aria-label="Mobile navigation"
        className={`fixed inset-x-0 bottom-0 z-40 ${hidePhoneTabBar || mobileSearchOpen ? 'hidden' : 'flex'} md:hidden h-[calc(4rem+env(safe-area-inset-bottom))] items-center justify-around border-t border-black/10 bg-white/80 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0b0f1a]/85 ${
          isShortsMode
            ? 'max-sm:border-white/35 max-sm:bg-black/45 dark:max-sm:border-white/35 dark:max-sm:bg-black/45 max-sm:[&_button]:!text-white'
            : ''
        }`}
      >
        {MOBILE_TAB_ITEMS.map((tab) => {
          const isCreate = tab.id === 'create';
          const active = highlightNav && route === tab.id;

          if (isCreate) {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={onOpenCreate}
                aria-label="Create post"
                className="inline-flex h-11 w-11 items-center justify-center text-[#3b3b3b] dark:text-slate-300 cursor-pointer"
              >
                <FigmaIcon src={FIGMA_ICONS.plusSolid} mode="mask" className="h-[44px] w-[44px]" />
              </button>
            );
          }

          if (tab.icon === 'avatar') {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(ROUTES.PROFILE)}
                aria-label="Profile"
                className={`h-8 w-8 overflow-hidden rounded-full ring-2 cursor-pointer ${
                  active ? 'ring-black dark:ring-white' : 'ring-transparent'
                }`}
              >
                <img
                  src={authUser?.avatar || defaultAvatar}
                  alt={authUser?.name || authUser?.username || 'Profile'}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => tab.id !== 'create' && onNavigate(tab.id)}
              aria-label={tab.label}
              className={`inline-flex h-11 w-11 items-center justify-center cursor-pointer ${
                active
                  ? 'text-black dark:text-white'
                  : 'text-[#3b3b3b] dark:text-slate-400'
              }`}
            >
              <NavIcon
                id={tab.id}
                active={active}
                solid
                className={`h-6 w-6 ${isShortsMode && active ? 'max-sm:[&_path]:fill-current' : ''}`}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
