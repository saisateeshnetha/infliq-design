/**
 * @module app/AppRoutes.tsx
 * Every URL of the website and the page it opens.
 */
import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants/navigation';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { PublicRoute } from '@/routes/PublicRoute';
import { PrivateRoute } from '@/routes/PrivateRoute';
import { PageLoader } from '@/components/common/PageLoader';
import { SplashView } from '@/pages/auth/SplashView';
import { LoginView } from '@/pages/auth/LoginView';
import { RegisterView } from '@/pages/auth/RegisterView';
import { ForgotPasswordView } from '@/pages/auth/ForgotPasswordView';
import type { FooterLink } from '@/types';
import { uniqueById } from '@/utils/collections';
import { AppLayout } from './AppLayout';
import {
  FeedView,
  BuzzView,
  ExploreView,
  CommunityHomeView,
  NotificationsAllView,
  ProfileView,
  PopularProfilesView,
  VideosHubView,
  CommunityDirectoryView,
  CreatePostStudioView,
  GoLiveView,
  MessagesInboxView,
  SettingsLayoutView,
  PublicUserProfileRoute,
} from './lazyPages';
import type { AppController } from './useAppController';

export function AppRoutes({ app }: { app: AppController }) {
  const {
    isDark,
    toggleTheme,
    nav,
    auth,
    feed,
    explore,
    videos,
    community,
    creation,
    messaging,
    profile,
    setPublicDocTitle,
    openUserProfile,
    openPostById,
    openPost,
    messageUser,
    debouncedQuery,
    filteredPosts,
    filteredPulsePins,
    filteredVerifiedPins,
    filteredHashtags,
    openSettings,
    handleSelectPostType,
  } = app;

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ================= PUBLIC AUTH ROUTES ================= */}
        <Route element={<PublicRoute />}>
          <Route
            path={ROUTE_PATHS.splash}
            element={<SplashView onContinue={() => nav.navigate(ROUTES.LOGIN)} />}
          />
          <Route
            path={ROUTE_PATHS.login}
            element={
              <LoginView
                auth={auth}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onForgotPassword={() => nav.navigate(ROUTES.FORGOT_PASSWORD)}
                onSignUp={() => nav.navigate(ROUTES.REGISTER)}
                onFooterNavigate={(link: FooterLink) => {
                  if (!auth.isAuthenticated) {
                    setPublicDocTitle(link.label);
                    return;
                  }
                  if (link.section) {
                    openSettings(link.section);
                  } else {
                    nav.navigate(link.route);
                  }
                }}
              />
            }
          />
          <Route
            path={ROUTE_PATHS.register}
            element={
              <RegisterView
                auth={auth}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onBackToLogin={() => nav.navigate(ROUTES.LOGIN)}
              />
            }
          />
          <Route
            path={ROUTE_PATHS['forgot-password']}
            element={
              <ForgotPasswordView
                auth={auth}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onBackToLogin={() => nav.navigate(ROUTES.LOGIN)}
              />
            }
          />
        </Route>

        {/* ================= PRIVATE STANDALONE ROUTES ================= */}
        <Route element={<PrivateRoute />}>
          <Route
            path={ROUTE_PATHS['go-live']}
            element={<GoLiveView creation={creation} onClose={() => nav.navigate(ROUTES.FEED)} />}
          />
          <Route
            path={ROUTE_PATHS['create-studio']}
            element={
              <CreatePostStudioView
                key={creation.composerId}
                creation={creation}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onOpenNotifications={() => nav.navigate(ROUTES.NOTIFICATIONS)}
                onClose={() => nav.navigate(ROUTES.FEED)}
              />
            }
          />
          <Route
            path={ROUTE_PATHS.settings}
            element={
              <SettingsLayoutView
                ctrl={profile}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onBackToApp={() => nav.navigate(auth.isAuthenticated ? ROUTES.PROFILE : ROUTES.LOGIN)}
                onOpenProfile={openUserProfile}
                onLogout={() => void auth.handleLogout()}
              />
            }
          />

          {/* ================= PRIVATE APP SHELL ROUTES ================= */}
          <Route element={<AppLayout app={app} />}>
            <Route
              path={ROUTE_PATHS.feed}
              element={
                <FeedView
                  stories={feed.stories}
                  posts={filteredPosts}
                  isLoading={feed.isFeedLoading}
                  isError={feed.isFeedError}
                  onRetry={() => void feed.refetchFeed()}
                  searchQuery={debouncedQuery}
                  onClearSearch={() => nav.setSearchQuery('')}
                  onOpenStory={(idx) => feed.setActiveStoryIndex(idx)}
                  onOpenPostModal={(post) => feed.setActivePostModal(post)}
                  onToggleLike={feed.toggleLikePost}
                  onOpenCreateStory={() => handleSelectPostType('story')}
                  onOpenProfile={openUserProfile}
                  onSharePost={(post) =>
                    explore.setSelectedVerifiedPin({
                      id: post.id,
                      author: post.author,
                      avatar: post.avatar,
                      image: post.images[0] || post.avatar,
                      caption: post.caption,
                      hashtags: post.hashtags,
                      location: post.location,
                      x: '50%',
                      y: '50%',
                    })
                  }
                  onSelectHashtag={(tag) => {
                    explore.setActiveTab('hashtags');
                    explore.setHashtagFilter('All');
                    nav.setSearchQuery(tag.replace(/^#/, ''));
                    nav.navigate(ROUTES.EXPLORE);
                  }}
                />
              }
            />
            <Route
              path={ROUTE_PATHS.explore}
              element={
                <ExploreView
                  activeTab={explore.activeTab}
                  onSelectTab={explore.setActiveTab}
                  hashtagFilter={explore.hashtagFilter}
                  onSelectHashtagFilter={explore.setHashtagFilter}
                  globalPulsePins={filteredPulsePins}
                  verifiedPins={filteredVerifiedPins}
                  isLoading={explore.isLoadingPins}
                  filteredHashtags={filteredHashtags}
                  onSelectEvent={(ev) => explore.setSelectedEvent(ev)}
                  onSelectVerifiedPin={(pin) => explore.setSelectedVerifiedPin(pin)}
                  onOpenPost={(post) => openPost(post)}
                />
              }
            />
            <Route
              path={ROUTE_PATHS.videos}
              element={<VideosHubView videos={videos} onOpenProfile={openUserProfile} />}
            />
            <Route
              path={ROUTE_PATHS.community}
              element={
                community.viewMode === 'directory' ? (
                  <CommunityDirectoryView
                    community={community}
                    isDark={isDark}
                    onToggleTheme={toggleTheme}
                    onOpenNotifications={() => nav.navigate(ROUTES.NOTIFICATIONS)}
                    onOpenMyProfile={() => nav.navigate(ROUTES.PROFILE)}
                    onOpenProfile={openUserProfile}
                    suggestedProfiles={feed.popularProfiles}
                  />
                ) : (
                  <CommunityHomeView
                    community={community}
                    onOpenProfile={openUserProfile}
                    suggestedProfiles={feed.popularProfiles}
                  />
                )
              }
            />
            <Route
              path={ROUTE_PATHS.buzz}
              element={
                <BuzzView
                  buzzItems={
                    debouncedQuery
                      ? feed.buzzItems.filter((b) =>
                          b.alt.toLowerCase().includes(debouncedQuery)
                        )
                      : feed.buzzItems
                  }
                />
              }
            />
            <Route
              path={ROUTE_PATHS.messages}
              element={
                <MessagesInboxView
                  messaging={messaging}
                  suggestedContacts={uniqueById([
                    ...[...profile.followingList, ...profile.followersList].map(
                      ({ id, name, avatar, handle }) => ({ id, name, avatar, handle })
                    ),
                    ...feed.popularProfiles.map((u) => ({
                      id: u.id,
                      name: u.name,
                      avatar: u.avatar,
                      handle: u.location || '',
                    })),
                  ])}
                  onOpenProfile={openUserProfile}
                  onBack={() => nav.navigate(ROUTES.FEED)}
                />
              }
            />
            <Route
              path={ROUTE_PATHS.notifications}
              element={
                <NotificationsAllView
                  notifications={
                    debouncedQuery
                      ? messaging.notifications.filter(
                          (n) =>
                            n.name.toLowerCase().includes(debouncedQuery) ||
                            n.text.toLowerCase().includes(debouncedQuery)
                        )
                      : messaging.notifications
                  }
                  unreadCount={messaging.unreadNotificationsCount}
                  onAccept={messaging.acceptNotification}
                  onDecline={feed.declineRequest}
                  onMarkRead={messaging.markNotificationRead}
                  onMarkAllRead={messaging.markAllNotificationsRead}
                  onDeleteNotification={messaging.deleteNotification}
                  onOpenProfile={openUserProfile}
                  onOpenPost={(id) => void openPostById(id)}
                  onBack={() => nav.navigate(ROUTES.FEED)}
                />
              }
            />
            <Route
              path={ROUTE_PATHS.profile}
              element={
                <ProfileView
                  profileCtrl={profile}
                  onEditProfile={() => openSettings('personal-info')}
                  onOpenNotifications={() => nav.navigate(ROUTES.NOTIFICATIONS)}
                  onOpenSettingsMenu={() => {
                    profile.setMobileSettingsDetailOpen(false);
                    nav.navigate(ROUTES.SETTINGS);
                  }}
                  onOpenUserProfile={openUserProfile}
                  onOpenPost={openPost}
                />
              }
            />
            <Route
              path={ROUTE_PATHS['popular-profiles']}
              element={
                <PopularProfilesView
                  profiles={feed.popularProfiles}
                  onBack={() => nav.navigate(ROUTES.FEED)}
                  onToggleFollow={feed.toggleFollowProfile}
                  onOpenProfile={openUserProfile}
                />
              }
            />
            <Route
              path="/:username"
              element={
                <PublicUserProfileRoute
                  authUserId={auth.user?.id}
                  authUsername={auth.user?.username}
                  popularProfiles={feed.popularProfiles}
                  posts={feed.posts}
                  followingList={profile.followingList}
                  followersList={profile.followersList}
                  onClose={() => nav.navigate(ROUTES.FEED)}
                  onOpenPost={openPost}
                  onSelectUser={openUserProfile}
                  onMessageUser={messageUser}
                />
              }
            />
          </Route>
        </Route>

        {/* ================= ROOT & FALLBACK REDIRECTS ================= */}
        <Route
          path="/"
          element={
            <Navigate to={auth.isAuthenticated ? ROUTE_PATHS.feed : ROUTE_PATHS.login} replace />
          }
        />
        <Route
          path="*"
          element={
            <Navigate to={auth.isAuthenticated ? ROUTE_PATHS.feed : ROUTE_PATHS.login} replace />
          }
        />
      </Routes>
    </Suspense>
  );
}
