/**
 * @module app/useAppController.ts
 * Joins the page controllers and holds what several pages share: open pop-ups, search, titles and navigation.
 */
import { apiFailure, loadErrorText, privateAccountOwner, type ApiPerson } from '@/utils/apiShapes';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useTimeSpentTracker } from '@/hooks/useTimeSpentTracker';
import { useGetPostMetricsMutation, useLazyGetPostByIdQuery } from '@/services/api';
import toast from 'react-hot-toast';
import { ROUTES } from '@/constants/navigation';
import { getRouteForPath } from '@/routes/routePaths';
import { useThemeController } from '@/hooks/controllers/useThemeController';
import { useNavigationController } from '@/hooks/controllers/useNavigationController';
import { useAuthController } from '@/hooks/controllers/useAuthController';
import { mapApiPost, useFeedController } from '@/hooks/controllers/useFeedController';
import { useExploreController } from '@/hooks/controllers/useExploreController';
import { useVideosController } from '@/hooks/controllers/useVideosController';
import { useCommunityController } from '@/hooks/controllers/useCommunityController';
import { useCreationController } from '@/hooks/controllers/useCreationController';
import { useMessagingController } from '@/hooks/controllers/useMessagingController';
import { useProfileSettingsController } from '@/hooks/controllers/useProfileSettingsController';
import type { FeedPost } from '@/types';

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

export function useAppController() {
  const { isDark, toggleTheme } = useThemeController();
  const nav = useNavigationController();
  const auth = useAuthController({
    onLoginSuccess: () => nav.navigate(ROUTES.FEED),
    onLogoutSuccess: () => nav.navigate(ROUTES.LOGIN),
    onPhoneNeedsSignUp: () => nav.navigate(ROUTES.REGISTER),
  });
  const feed = useFeedController();
  const explore = useExploreController();
  const videos = useVideosController();
  const community = useCommunityController();
  const creation = useCreationController();
  const messaging = useMessagingController();
  const profile = useProfileSettingsController();
  const [postModalCollection, setPostModalCollection] = useState<FeedPost[]>([]);
  const [publicDocTitle, setPublicDocTitle] = useState<string | null>(null);
  const routerNavigate = useNavigate();
  const location = useLocation();
  /** Set when a post turned out to belong to a private account. */
  const [privatePost, setPrivatePost] = useState<{ owner: ApiPerson | null } | null>(null);
  const [showVisionUpload, setShowVisionUpload] = useState(false);
  useRealtimeSync(auth.isAuthenticated, auth.accessToken);
  useTimeSpentTracker(auth.isAuthenticated);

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
  const [fetchPost] = useLazyGetPostByIdQuery();
  const [fetchMetrics] = useGetPostMetricsMutation();
  const openPostById = async (postId: string) => {
    try {
      // The single-post response has no like/comment counts, so they come from the metrics API.
      const [{ post }, counts] = await Promise.all([
        fetchPost(postId).unwrap(),
        fetchMetrics({ postIds: [postId] })
          .unwrap()
          .then((r) => r.metrics?.[postId] as Record<string, unknown> | undefined)
          .catch(() => undefined),
      ]);
      if (!post?.id) throw new Error('missing post');
      openPost(mapApiPost({ ...post, ...counts, viewerHasLiked: counts?.isLiked }));
    } catch (error) {
      if (apiFailure(error).code === 'PRIVATE_ACCOUNT') setPrivatePost({ owner: privateAccountOwner(error) });
      else toast.error(error instanceof Error ? 'This post is no longer available' : loadErrorText(error));
    }
  };
  /** Opens a post pop-up; `collection` is the list its previous/next arrows move through. */
  const openPost = (post: FeedPost, collection: FeedPost[] = []) => {
    setPostModalCollection(collection);
    feed.setActivePostModal(post);
  };
  const messageUser = (userId: string, person?: { name: string; avatar?: string }) => {
    messaging.openChatWithUser({
      id: userId,
      name: person?.name || 'Creator',
      avatar: person?.avatar,
    });
    nav.navigate(ROUTES.MESSAGES);
  };
  // The browser's Back/Forward must not leave a pop-up from the previous page on top of the new one.
  const closeOverlays = useEffectEvent(() => {
    feed.setActivePostModal(null);
    feed.setActiveStoryIndex(null);
    explore.setSelectedEvent(null);
    explore.setSelectedVerifiedPin(null);
    nav.setShowNewPostTypeModal(false);
    nav.closeMenus();
    setPostModalCollection([]);
    setPublicDocTitle(null);
    setShowVisionUpload(false);
    setPrivatePost(null);
  });
  // A copied link (/feed?post=… or /videos?short=…) opens its post once, then leaves the address clean.
  const linkParams = new URLSearchParams(location.search);
  const linkedPostId = linkParams.get('post') ?? linkParams.get('short');
  const openLinkedPost = useEffectEvent((id: string) => {
    routerNavigate(location.pathname, { replace: true });
    void openPostById(id);
  });
  useEffect(() => {
    if (!linkedPostId || !auth.isAuthenticated) return;
    const timer = window.setTimeout(() => openLinkedPost(linkedPostId));
    return () => window.clearTimeout(timer);
  }, [linkedPostId, auth.isAuthenticated]);
  useEffect(() => {
    const onPopState = () => closeOverlays();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const debouncedQuery = useDebouncedValue(nav.searchQuery.trim().toLowerCase(), 180);

  useEffect(() => {
    document.title =
      (getRouteForPath(location.pathname) && ROUTE_TITLES[nav.route]) || 'INFLIQ — Connects in an instant';
  }, [location.pathname, nav.route]);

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
    isPublicProfilePage ||
    nav.route === ROUTES.PROFILE ||
    nav.route === ROUTES.NOTIFICATIONS ||
    nav.route === ROUTES.FEED ||
    nav.route === ROUTES.EXPLORE ||
    nav.route === ROUTES.BUZZ ||
    (nav.route === ROUTES.COMMUNITY && community.viewMode === 'home') ||
    (nav.route === ROUTES.VIDEOS && videos.mode === 'shorts');

  return {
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
    postModalCollection,
    setPostModalCollection,
    publicDocTitle,
    setPublicDocTitle,
    routerNavigate,
    showVisionUpload,
    setShowVisionUpload,
    privatePost,
    setPrivatePost,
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
    isPublicProfilePage,
    showRightRail,
  };
}

export type AppController = ReturnType<typeof useAppController>;
