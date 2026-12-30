/**
 * @module App.tsx
 * Root application router, lazy module loading, global modal orchestration, and error boundary shell.
 */
import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useRealtimeSync } from './hooks/useRealtimeSync';
import {
  useGetPublicAppConfigQuery,
  useGetPublicBannersQuery,
} from './services/infliqApi';
import { ROUTES } from './models/NavigationModel';
import { ROUTE_PATHS, getRouteForPath } from './routes/routePaths';
import { PublicRoute } from './routes/PublicRoute';
import { PrivateRoute } from './routes/PrivateRoute';
import { PageLoader } from './routes/PageLoader';
import { lazyWithRetry } from './routes/lazyWithRetry';
import { AppErrorBoundary } from './views/components/common/ErrorBoundary';
import { NetworkStatusBanner } from './views/components/common/NetworkStatusBanner';

import { useThemeController } from './controllers/useThemeController';
import { useNavigationController } from './controllers/useNavigationController';
import { useAuthController } from './controllers/useAuthController';
import { useFeedController } from './controllers/useFeedController';
import { useExploreController } from './controllers/useExploreController';
import { useVideosController } from './controllers/useVideosController';
import { useCommunityController } from './controllers/useCommunityController';
import { useCreationController } from './controllers/useCreationController';
import { useMessagingController } from './controllers/useMessagingController';
import { useProfileSettingsController } from './controllers/useProfileSettingsController';

import { AppShellView } from './views/components/AppShellView';
import { RightRailView } from './views/components/RightRailView';

import { SplashView } from './views/auth/SplashView';
import { LoginView } from './views/auth/LoginView';
import { RegisterView } from './views/auth/RegisterView';
import { ForgotPasswordView } from './views/auth/ForgotPasswordView';

import { PrivacyConsentBanner } from './views/components/common/PrivacyConsentBanner';
import type { FooterLink } from './types';

// Lazy-loaded modules with retry for production code-splitting & CDN resilience
const FeedView = lazyWithRetry(() =>
  import('./views/feed/FeedView').then((m) => ({ default: m.FeedView }))
);
const PostDetailModal = lazyWithRetry(() =>
  import('./views/feed/PostDetailModal').then((m) => ({ default: m.PostDetailModal }))
);
const StoryViewerModal = lazyWithRetry(() =>
  import('./views/feed/StoryViewerModal').then((m) => ({ default: m.StoryViewerModal }))
);
const BuzzView = lazyWithRetry(() =>
  import('./views/feed/BuzzView').then((m) => ({ default: m.BuzzView }))
);
const ExploreView = lazyWithRetry(() =>
  import('./views/explore/ExploreView').then((m) => ({ default: m.ExploreView }))
);
const EventDetailModal = lazyWithRetry(() =>
  import('./views/explore/EventDetailModal').then((m) => ({ default: m.EventDetailModal }))
);
const SharePostModal = lazyWithRetry(() =>
  import('./views/explore/SharePostModal').then((m) => ({ default: m.SharePostModal }))
);
const CommunityHomeView = lazyWithRetry(() =>
  import('./views/community/CommunityHomeView').then((m) => ({ default: m.CommunityHomeView }))
);
const NotificationsAllView = lazyWithRetry(() =>
  import('./views/messaging/NotificationsAllView').then((m) => ({
    default: m.NotificationsAllView,
  }))
);
const ProfileView = lazyWithRetry(() =>
  import('./views/profile/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const PopularProfilesView = lazyWithRetry(() =>
  import('./views/profile/PopularProfilesView').then((m) => ({
    default: m.PopularProfilesView,
  }))
);
const NewPostTypeModal = lazyWithRetry(() =>
  import('./views/creation/NewPostTypeModal').then((m) => ({ default: m.NewPostTypeModal }))
);
const VideosHubView = lazyWithRetry(() =>
  import('./views/videos/VideosHubView').then((m) => ({ default: m.VideosHubView }))
);
const CommunityDirectoryView = lazyWithRetry(() =>
  import('./views/community/CommunityDirectoryView').then((m) => ({
    default: m.CommunityDirectoryView,
  }))
);
const CreatePostStudioView = lazyWithRetry(() =>
  import('./views/creation/CreatePostStudioView').then((m) => ({
    default: m.CreatePostStudioView,
  }))
);
const GoLiveView = lazyWithRetry(() =>
  import('./views/creation/GoLiveView').then((m) => ({ default: m.GoLiveView }))
);
const MessagesInboxView = lazyWithRetry(() =>
  import('./views/messaging/MessagesInboxView').then((m) => ({ default: m.MessagesInboxView }))
);
const SettingsLayoutView = lazyWithRetry(() =>
  import('./views/profile/SettingsLayoutView').then((m) => ({ default: m.SettingsLayoutView }))
);
const PublicProfileModal = lazyWithRetry(() =>
  import('./views/profile/PublicProfileModal').then((m) => ({ default: m.PublicProfileModal }))
);

function PublicUserProfileRoute({
  authUserId,
  authUsername,
  popularProfiles,
  posts,
  followingList,
  followersList,
  onClose,
  onOpenPost,
  onSelectUser,
  onMessageUser,
}: {
  authUserId?: string;
  authUsername?: string;
  popularProfiles: Array<{ id: string; name: string; avatar?: string; verified?: boolean; location?: string }>;
  posts: import('./types').FeedPost[];
  followingList: Array<{ id: string; name: string; handle: string; avatar?: string }>;
  followersList: Array<{ id: string; name: string; handle: string; avatar?: string }>;
  onClose: () => void;
  onOpenPost: (post: import('./types').FeedPost, collection?: import('./types').FeedPost[]) => void;
  onSelectUser: (uid: string, uname?: string) => void;
  onMessageUser: (uid: string, profile?: { name: string; avatar?: string }) => void;
}) {
  const { username = '' } = useParams();
  const location = useLocation();
  const stateUserId = (location.state as { userId?: string } | null)?.userId;
  const normalized = decodeURIComponent(username).replace(/^@/, '').toLowerCase();

  const resolvedUserId =
    stateUserId ||
    (authUsername && authUsername.toLowerCase() === normalized ? authUserId : undefined) ||
    popularProfiles.find(
      (p) => p.id === username || p.name.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.id ||
    followingList.find(
      (u) =>
        u.id === username ||
        u.handle.replace(/^@/, '').toLowerCase() === normalized ||
        u.name.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.id ||
    followersList.find(
      (u) =>
        u.id === username ||
        u.handle.replace(/^@/, '').toLowerCase() === normalized ||
        u.name.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.id ||
    posts.find(
      (p) =>
        p.authorId === username || p.author.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.authorId ||
    username;

  const matchedPopular = popularProfiles.find((p) => p.id === resolvedUserId);
  const matchedFollowing = followingList.find((u) => u.id === resolvedUserId);
  const matchedFollower = followersList.find((u) => u.id === resolvedUserId);
  const matchedPostAuthor = posts.find((p) => p.authorId === resolvedUserId);
  const fallbackUser = {
    name:
      matchedPopular?.name ||
      matchedFollowing?.name ||
      matchedFollower?.name ||
      matchedPostAuthor?.author,
    username: (
      matchedFollowing?.handle ||
      matchedFollower?.handle ||
      matchedPopular?.name ||
      ''
    )
      .replace(/^@/, '')
      .toLowerCase()
      .replace(/\s+/g, '.'),
    avatar:
      matchedPopular?.avatar ||
      matchedFollowing?.avatar ||
      matchedFollower?.avatar ||
      matchedPostAuthor?.avatar,
    verified: matchedPopular?.verified ?? matchedPostAuthor?.verified,
    location: matchedPopular?.location,
  };
  const fallbackPosts = posts.filter((p) => p.authorId === resolvedUserId);

  return (
    <PublicProfileModal
      variant="page"
      userId={resolvedUserId}
      fallbackUser={fallbackUser}
      fallbackPosts={fallbackPosts}
      onClose={onClose}
      onOpenPost={onOpenPost}
      onSelectUser={onSelectUser}
      onMessageUser={onMessageUser}
    />
  );
}

export default function App() {
  const { isDark, toggleTheme } = useThemeController();
  const nav = useNavigationController();
  const auth = useAuthController({
    onLoginSuccess: () => nav.navigate(ROUTES.FEED),
    onLogoutSuccess: () => nav.navigate(ROUTES.LOGIN),
  });
  const feed = useFeedController();
  const explore = useExploreController();
  const videos = useVideosController();
  const community = useCommunityController();
  const creation = useCreationController();
  const messaging = useMessagingController();
  const profile = useProfileSettingsController();
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [dismissedBannerId, setDismissedBannerId] = useState<string | null>(null);
  const { data: appConfig } = useGetPublicAppConfigQuery({ platform: 'web' });
  const { data: bannersData } = useGetPublicBannersQuery({ platform: 'web' });
  const activeBanner = Array.isArray(bannersData?.banners)
    ? bannersData.banners.find((b) => String(b.id || '') !== dismissedBannerId)
    : undefined;
  const [postModalCollection, setPostModalCollection] = useState<import('./types').FeedPost[]>([]);
  const [publicDocTitle, setPublicDocTitle] = useState<string | null>(null);
  const routerNavigate = useNavigate();
  const location = useLocation();
  useRealtimeSync(auth.isAuthenticated, auth.accessToken);

  const openUserProfile = (userId: string, handleOrName?: string) => {
    const clean = (handleOrName || userId)
      .replace(/^@/, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '.');
    const slug = clean || userId;
    if (auth.user?.id && userId === auth.user.id) {
      nav.navigate(ROUTES.PROFILE);
      return;
    }
    routerNavigate(`/${encodeURIComponent(slug)}`, { state: { userId } });
  };
  const debouncedQuery = useDebouncedValue(nav.searchQuery.trim().toLowerCase(), 180);

  useEffect(() => {
    const ROUTE_TITLES: Record<string, string> = {
      [ROUTES.FEED]: 'Feed — INFLIQ',
      [ROUTES.EXPLORE]: 'Explore — INFLIQ',
      [ROUTES.VIDEOS]: 'Videos & Shorts — INFLIQ',
      [ROUTES.COMMUNITY]: 'Community — INFLIQ',
      [ROUTES.BUZZ]: 'Buzz — INFLIQ',
      [ROUTES.MESSAGES]: 'Messages — INFLIQ',
      [ROUTES.NOTIFICATIONS]: 'Notifications — INFLIQ',
      [ROUTES.PROFILE]: 'Profile — INFLIQ',
      [ROUTES.SETTINGS]: 'Settings — INFLIQ',
      [ROUTES.LOGIN]: 'Sign In — INFLIQ',
      [ROUTES.REGISTER]: 'Create Account — INFLIQ',
      [ROUTES.FORGOT]: 'Reset Password — INFLIQ',
    };
    document.title = ROUTE_TITLES[nav.route] || 'INFLIQ — Connects in an instant';
  }, [nav.route]);

  const filteredPosts = useMemo(() => {
    if (!debouncedQuery) return feed.posts;
    return feed.posts.filter(
      (p) =>
        p.author.toLowerCase().includes(debouncedQuery) ||
        p.caption.toLowerCase().includes(debouncedQuery) ||
        p.hashtags.some((h) => h.toLowerCase().includes(debouncedQuery))
    );
  }, [debouncedQuery, feed.posts]);

  const filteredPulsePins = useMemo(() => {
    if (!debouncedQuery) return explore.globalPulsePins;
    return explore.globalPulsePins.filter(
      (p) =>
        p.title.toLowerCase().includes(debouncedQuery) ||
        (p.description ?? '').toLowerCase().includes(debouncedQuery)
    );
  }, [debouncedQuery, explore.globalPulsePins]);

  const filteredVerifiedPins = useMemo(() => {
    if (!debouncedQuery) return explore.verifiedPins;
    return explore.verifiedPins.filter(
      (p) =>
        p.author.toLowerCase().includes(debouncedQuery) ||
        (p.caption ?? '').toLowerCase().includes(debouncedQuery)
    );
  }, [debouncedQuery, explore.verifiedPins]);

  const filteredHashtags = useMemo(() => {
    if (!debouncedQuery) return explore.filteredHashtags;
    return explore.filteredHashtags.filter(
      (h) =>
        h.tag.toLowerCase().includes(debouncedQuery) ||
        (h.category ?? '').toLowerCase().includes(debouncedQuery)
    );
  }, [debouncedQuery, explore.filteredHashtags]);

  const openSettings = (section = 'personal-info') => {
    profile.setSettingsSection(section);
    profile.setMobileSettingsDetailOpen(section !== 'menu');
    nav.navigate(ROUTES.SETTINGS);
  };

  const handleSelectPostType = (typeId: string) => {
    nav.setShowNewPostTypeModal(false);
    if (typeId === 'live') {
      nav.navigate(ROUTES.GO_LIVE);
      return;
    }
    creation.setPostKind(typeId);
    creation.setStep('dropzone');
    nav.navigate(ROUTES.CREATE_STUDIO);
  };

  const isPublicProfilePage =
    !getRouteForPath(location.pathname) && location.pathname !== '/';

  const showRightRail =
    !isPublicProfilePage &&
    (nav.route === ROUTES.FEED ||
      nav.route === ROUTES.EXPLORE ||
      nav.route === ROUTES.BUZZ ||
      (nav.route === ROUTES.COMMUNITY && community.viewMode === 'home') ||
      (nav.route === ROUTES.VIDEOS && videos.mode === 'shorts'));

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

  const isCommunityDirectory =
    nav.route === ROUTES.COMMUNITY && community.viewMode === 'directory';

  const shellElement = isCommunityDirectory ? (
    <Outlet />
  ) : (
    <AppShellView
      route={nav.route}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      onNavigate={nav.navigate}
      searchQuery={nav.searchQuery}
      onSearchChange={nav.setSearchQuery}
      onOpenCreate={() => nav.setShowNewPostTypeModal(true)}
      chats={messaging.chats}
      onOpenChatThread={(chatId) => {
        messaging.setActiveChatId(chatId);
        messaging.setMobileThreadOpen(true);
      }}
      showMessagesRail={
        nav.route !== ROUTES.MESSAGES &&
        nav.route !== ROUTES.CREATE_STUDIO &&
        !(nav.route === ROUTES.COMMUNITY && community.viewMode === 'directory')
      }
      isVisionMode={nav.route === ROUTES.VIDEOS && videos.mode === 'vision'}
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
      <Outlet />
    </AppShellView>
  );

  return (
    <AppErrorBoundary resetKeys={[nav.route]}>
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
          <Route element={shellElement}>
            <Route
              path={ROUTE_PATHS.feed}
              element={
                <FeedView
                  stories={feed.stories}
                  posts={filteredPosts}
                  mobileFeedMode={feed.mobileFeedMode}
                  onChangeMobileFeedMode={feed.setMobileFeedMode}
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
                  filteredHashtags={filteredHashtags}
                  onSelectEvent={(ev) => explore.setSelectedEvent(ev)}
                  onSelectVerifiedPin={(pin) => explore.setSelectedVerifiedPin(pin)}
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
                  suggestedContacts={Array.from(
                    new Map(
                      [
                        ...profile.followingList.map((u) => ({
                          id: u.id,
                          name: u.name,
                          avatar: u.avatar,
                          handle: u.handle,
                        })),
                        ...profile.followersList.map((u) => ({
                          id: u.id,
                          name: u.name,
                          avatar: u.avatar,
                          handle: u.handle,
                        })),
                        ...feed.popularProfiles.map((u) => ({
                          id: u.id,
                          name: u.name,
                          avatar: u.avatar,
                          handle: u.location || '',
                        })),
                      ].map((c) => [c.id, c])
                    ).values()
                  )}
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
                  onOpenSettingsMenu={() => {
                    profile.setMobileSettingsDetailOpen(false);
                    nav.navigate(ROUTES.SETTINGS);
                  }}
                  onOpenUserProfile={openUserProfile}
                  onOpenPost={(post, collection) => {
                    setPostModalCollection(collection ?? []);
                    feed.setActivePostModal(post);
                  }}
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
                  onOpenPost={(post, collection) => {
                    setPostModalCollection(collection ?? []);
                    feed.setActivePostModal(post);
                  }}
                  onSelectUser={openUserProfile}
                  onMessageUser={(uid, prof) => {
                    messaging.openChatWithUser({
                      id: uid,
                      name: prof?.name || 'Creator',
                      avatar: prof?.avatar,
                    });
                    nav.navigate(ROUTES.MESSAGES);
                  }}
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

      {/* Global Authenticated Modals */}
      <NewPostTypeModal
        open={nav.showNewPostTypeModal}
        postTypes={creation.postTypes}
        onSelectType={handleSelectPostType}
        onClose={() => nav.setShowNewPostTypeModal(false)}
      />

      {(() => {
        const activeIdx = feed.activePostModal
          ? postModalCollection.findIndex((p) => p.id === feed.activePostModal?.id)
          : -1;
        return (
          <PostDetailModal
            key={feed.activePostModal?.id || 'post-modal'}
            post={feed.activePostModal}
            commentInput={feed.commentInput}
            onChangeComment={feed.setCommentInput}
            onAddComment={feed.addComment}
            onToggleLike={feed.toggleLikePost}
            hasPrevPost={activeIdx > 0}
            hasNextPost={activeIdx >= 0 && activeIdx < postModalCollection.length - 1}
            onPrevPost={() => {
              if (activeIdx > 0) feed.setActivePostModal(postModalCollection[activeIdx - 1]);
            }}
            onNextPost={() => {
              if (activeIdx >= 0 && activeIdx < postModalCollection.length - 1) {
                feed.setActivePostModal(postModalCollection[activeIdx + 1]);
              }
            }}
            onOpenProfile={(uid, uname) => {
              feed.setActivePostModal(null);
              setPostModalCollection([]);
              openUserProfile(uid, uname);
            }}
            onClose={() => {
              feed.setActivePostModal(null);
              setPostModalCollection([]);
            }}
          />
        );
      })()}

      <StoryViewerModal
        stories={feed.stories}
        activeIndex={feed.activeStoryIndex}
        onSelectIndex={feed.setActiveStoryIndex}
        onClose={() => feed.setActiveStoryIndex(null)}
        onOpenCreateStory={() => {
          feed.setActiveStoryIndex(null);
          handleSelectPostType('story');
        }}
        onOpenProfile={(uid, uname) => {
          feed.setActiveStoryIndex(null);
          openUserProfile(uid, uname);
        }}
        onMessageUser={(uid, prof) => {
          feed.setActiveStoryIndex(null);
          messaging.openChatWithUser({
            id: uid,
            name: prof?.name || 'Creator',
            avatar: prof?.avatar,
          });
          nav.navigate(ROUTES.MESSAGES);
        }}
      />

      <EventDetailModal
        event={explore.selectedEvent}
        bookedEventId={explore.bookedEventId}
        onBookEvent={(id) => explore.setBookedEventId(id)}
        onClose={() => explore.setSelectedEvent(null)}
      />

      <SharePostModal
        pin={explore.selectedVerifiedPin}
        friends={Array.from(
          new Map(
            [
              ...explore.shareFriends,
              ...profile.followingList.map((u) => ({ id: u.id, name: u.name, avatar: u.avatar, location: '' })),
              ...profile.followersList.map((u) => ({ id: u.id, name: u.name, avatar: u.avatar, location: '' })),
              ...feed.popularProfiles.map((u) => ({ id: u.id, name: u.name, avatar: u.avatar, location: u.location || '' })),
            ].map((f) => [f.id, f])
          ).values()
        )}
        selectedFriends={explore.selectedFriends}
        onToggleFriend={explore.toggleShareFriend}
        shareNote={explore.shareNote}
        onChangeNote={explore.setShareNote}
        shareSent={explore.shareSent}
        onSend={explore.sendShare}
        onPrevPin={
          explore.verifiedPins.length > 1
            ? () => {
                const idx = explore.verifiedPins.findIndex(
                  (p) => p.id === explore.selectedVerifiedPin?.id
                );
                if (idx >= 0) {
                  const prevIdx =
                    (idx - 1 + explore.verifiedPins.length) % explore.verifiedPins.length;
                  explore.setSelectedVerifiedPin(explore.verifiedPins[prevIdx]);
                }
              }
            : undefined
        }
        onNextPin={
          explore.verifiedPins.length > 1
            ? () => {
                const idx = explore.verifiedPins.findIndex(
                  (p) => p.id === explore.selectedVerifiedPin?.id
                );
                if (idx >= 0) {
                  const nextIdx = (idx + 1) % explore.verifiedPins.length;
                  explore.setSelectedVerifiedPin(explore.verifiedPins[nextIdx]);
                }
              }
            : undefined
        }
        onClose={() => explore.setSelectedVerifiedPin(null)}
      />

      <PrivacyConsentBanner />
      <NetworkStatusBanner />
      {(appConfig?.maintenanceMode || activeBanner) && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 max-w-sm rounded-2xl border border-[#5f03ff]/30 bg-white/95 px-4 py-3 text-xs text-black shadow-lg backdrop-blur dark:border-[#5f03ff]/40 dark:bg-[#111827]/95 dark:text-white"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-bold text-[#5f03ff] dark:text-[#b794ff]">
                {appConfig?.maintenanceMode
                  ? 'Scheduled Maintenance'
                  : String(activeBanner?.title || 'Announcement')}
              </p>
              <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                {appConfig?.maintenanceMode
                  ? appConfig.maintenanceMessage || 'Some features may be temporarily unavailable.'
                  : String(activeBanner?.message || activeBanner?.body || '')}
              </p>
            </div>
            {!appConfig?.maintenanceMode && activeBanner && (
              <button
                type="button"
                onClick={() => setDismissedBannerId(String(activeBanner.id || ''))}
                className="shrink-0 text-[11px] font-semibold text-slate-400 hover:text-black dark:hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}
      <PublicProfileModal
        userId={viewingProfileId}
        onClose={() => setViewingProfileId(null)}
        onOpenPost={(post, collection) => {
                    setPostModalCollection(collection ?? []);
                    feed.setActivePostModal(post);
                  }}
        onSelectUser={(nextId, uname) => {
          setViewingProfileId(null);
          openUserProfile(nextId, uname);
        }}
        onMessageUser={(uid, prof) => {
          setViewingProfileId(null);
          messaging.openChatWithUser({
            id: uid,
            name: prof?.name || 'Creator',
            avatar: prof?.avatar,
          });
          nav.navigate(ROUTES.MESSAGES);
        }}
      />
      {publicDocTitle && (
        <div
          onClick={() => setPublicDocTitle(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-[24px] bg-white p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#1e1d30]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-black dark:text-white">{publicDocTitle}</h2>
              <button
                type="button"
                onClick={() => setPublicDocTitle(null)}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-black dark:bg-white/10 dark:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {publicDocTitle === 'Terms'
                ? 'By using INFLIQ, you confirm you are at least 13 years old, own or have rights to the media you share, and agree to follow our community safety and copyright standards.'
                : publicDocTitle === 'Privacy'
                  ? 'INFLIQ collects only the account, profile, and content data required to power your feed, messaging, and live features. Credentials are encrypted and personal data is never sold.'
                  : publicDocTitle === 'About'
                    ? 'INFLIQ connects creators and communities in an instant with real-time feeds, global pulse exploration, short reels, vision videos, and live rooms.'
                    : `INFLIQ ${publicDocTitle}: Contact support@infliq.app or sign in to access full Settings & Support tools.`}
            </p>
          </div>
        </div>
      )}
    </Suspense>
    </AppErrorBoundary>
  );
}
