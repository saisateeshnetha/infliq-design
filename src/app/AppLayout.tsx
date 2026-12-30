/**
 * @module app/AppLayout.tsx
 * Frame around every signed-in page: menus, top bar and right rail.
 */
import { Suspense, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { ROUTES } from '@/constants/navigation';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { PageLoader } from '@/components/common/PageLoader';
import { AppShellView } from '@/layouts/AppShellView';
import { RightRailView } from '@/layouts/RightRailView';
import type { AppController } from './useAppController';

export function AppLayout({ app }: { app: AppController }) {
  const {
    isDark,
    toggleTheme,
    nav,
    auth,
    feed,
    videos,
    community,
    messaging,
    routerNavigate,
    setShowVisionUpload,
    openUserProfile,
    openPostById,
    openPost,
    openSettings,
    isPublicProfilePage,
    showRightRail,
  } = app;

  const rightRailNode: ReactNode = showRightRail ? (
    <RightRailView
      requests={feed.requests}
      popularProfiles={feed.popularProfiles}
      onAcceptRequest={feed.acceptRequest}
      onDeclineRequest={feed.declineRequest}
      onToggleFollow={feed.toggleFollowProfile}
      onOpenProfile={openUserProfile}
      onViewAllRequests={() => routerNavigate(`${ROUTE_PATHS.notifications}?tab=requests`)}
      onViewAllProfiles={() => nav.navigate(ROUTES.POPULAR_PROFILES)}
    />
  ) : null;

  // The community directory draws its own full-width header, so it has no app frame.
  if (nav.route === ROUTES.COMMUNITY && community.viewMode === 'directory') return <Outlet />;

  return (
    <AppShellView
      route={nav.route}
      highlightNav={!isPublicProfilePage}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      onNavigate={nav.navigate}
      searchQuery={nav.searchQuery}
      onSearchChange={nav.setSearchQuery}
      onOpenCreate={() =>
        nav.route === ROUTES.VIDEOS && videos.mode === 'vision'
          ? setShowVisionUpload(true)
          : nav.setShowNewPostTypeModal(true)
      }
      onOpenProfile={openUserProfile}
      onOpenPost={(post) => openPost(post)}
      onOpenPostById={(id) => void openPostById(id)}
      onOpenCommunity={(name) => {
        community.setCountryFilter('All Regions');
        community.setSearchTerm(name);
        community.setViewMode('directory');
        nav.navigate(ROUTES.COMMUNITY);
      }}
      chats={messaging.chats}
      onOpenChatThread={(chatId) => {
        messaging.setActiveChatId(chatId);
        messaging.setMobileThreadOpen(true);
      }}
      showMessagesRail={nav.route !== ROUTES.MESSAGES && nav.route !== ROUTES.CREATE_STUDIO}
      isShortsMode={
        nav.route === ROUTES.VIDEOS &&
        videos.mode === 'shorts' &&
        (videos.isShortsLoading || Boolean(videos.currentShort))
      }
      isVisionMode={nav.route === ROUTES.VIDEOS && videos.mode === 'vision'}
      hidePhoneTabBar={
        nav.route === ROUTES.MESSAGES &&
        Boolean(messaging.activeChat) &&
        (messaging.mobileThreadOpen || messaging.inVideoCall)
      }
      isVisionWatching={
        nav.route === ROUTES.VIDEOS && videos.mode === 'vision' && Boolean(videos.watchingVideo)
      }
      onVisionBack={() => videos.setWatchingVideo(null)}
      rightRail={rightRailNode}
      showNotifPopover={nav.showNotifPopover}
      onToggleNotifPopover={nav.toggleNotifPopover}
      showUserMenu={nav.showUserMenu}
      onToggleUserMenu={nav.toggleUserMenu}
      onCloseMenus={nav.closeMenus}
      notifications={messaging.notifications}
      unreadNotificationsCount={messaging.unreadNotificationsCount}
      onAcceptNotification={messaging.acceptNotification}
      onMarkNotificationRead={messaging.markNotificationRead}
      onMarkAllNotificationsRead={messaging.markAllNotificationsRead}
      onOpenSettings={openSettings}
      onSignOut={auth.handleLogout}
    >
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AppShellView>
  );
}
