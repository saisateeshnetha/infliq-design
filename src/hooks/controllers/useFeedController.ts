/**
 * @module hooks/controllers/useFeedController.ts
 * Controller hook managing Feed state, live API hydration, side effects, and engagement actions.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import {
  useGetExploreFeedQuery,
  useGetGlobalPulseFeedQuery,
  useGetHomeFeedQuery,
  useGetIncomingRequestsQuery,
  useGetFollowingListQuery,
  useGetPostMetricsMutation,
  useGetSocialSuggestionsQuery,
  useGetStoriesQuery,
  useRespondNotificationMutation,
  useSyncFeedCommentMutation,
  useSyncFeedLikeMutation,
  useSyncFollowProfileMutation,
} from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  acceptRequest,
  addCommentToPost,
  undoComment,
  declineRequest,
  setActivePostModal,
  setActiveStoryIndex,
  setCommentInput,
  toggleFollowProfile,
  toggleLikePost,
} from '@/store/slices/feedSlice';
import toast from 'react-hot-toast';
import { toEngagementControls, formatTimeAgo, runAction, runOrUndo, errorMessage } from '@/utils/apiShapes';
import type { BuzzItem, FeedPost, FollowRequest, PopularProfile, StoryItem } from '@/types';

export function mapApiPost(raw: Record<string, unknown>): FeedPost {
  const isAnonymous = Boolean(raw.isAnonymous ?? raw.is_anonymous);
  const realAuthor = (raw.author as Record<string, unknown> | undefined) ?? {};
  // The owner still gets their own details back; only the id is kept, for the owner menu.
  const authorObj: Record<string, unknown> = isAnonymous ? { id: realAuthor.id, name: 'Anonymous' } : realAuthor;
  const mediaList = Array.isArray(raw.media) ? (raw.media as Array<Record<string, unknown>>) : [];
  const isVideoItem = (m: Record<string, unknown>) => {
    const t = String(m.media_type || m.kind || m.type || '').toLowerCase();
    const u = String(m.hls_url || m.cdn_url || m.cdnUrl || m.url || '').toLowerCase();
    return t === 'video' || /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(u);
  };
  const videoMedia = mediaList.find(isVideoItem);
  const videoUrl = videoMedia
    ? resolveMediaUrl(String(videoMedia.hls_url || videoMedia.cdn_url || videoMedia.cdnUrl || videoMedia.url || ''))
    : undefined;
  const media = mediaList.map((m) => ({
    kind: (isVideoItem(m) ? 'video' : 'image') as 'image' | 'video',
    cdn_url: resolveMediaUrl(String(m.cdn_url || m.cdnUrl || m.url || '')),
    thumbnail_url: resolveMediaUrl(String(m.thumbnail_url || m.thumbnailUrl || '')),
    hls_url: resolveMediaUrl(String(m.hls_url || '')),
  }));
  const images = mediaList
    .map((m) =>
      resolveMediaUrl(
        isVideoItem(m)
          ? String(m.thumbnail_url || m.thumbnailUrl || '')
          : String(m.cdn_url || m.cdnUrl || m.url || m.thumbnail_url || m.thumbnailUrl || '')
      )
    )
    .filter(Boolean);
  const caption = String(raw.caption || '');
  const hashtags = Array.isArray(raw.hashtags)
    ? raw.hashtags.map(String)
    : caption.match(/#[a-zA-Z0-9_]+/g) || ['#INFLIQ'];

  return {
    id: String(raw.id || ''),
    authorId: String(authorObj.id || raw.author_id || raw.authorId || ''),
    author: String(authorObj.name || authorObj.username || raw.authorName || 'INFLIQ Creator'),
    username: String(authorObj.username || ''),
    location: String(raw.location || ''),
    verified: Boolean(authorObj.isVerified ?? authorObj.verified ?? raw.verified),
    avatar: resolveMediaUrl(String(authorObj.avatar || raw.authorAvatar || ''), true),
    timeAgo: String(
      raw.timeAgo ||
        (raw.created_at || raw.createdAt
          ? formatTimeAgo(raw.created_at || raw.createdAt)
          : 'Just now')
    ),
    layout:
      images.length >= 5
        ? 'five-bento'
        : images.length === 4
          ? 'four-hero'
          : images.length === 3
            ? 'three-split'
            : undefined,
    images,
    videoUrl,
    media,
    caption,
    hashtags,
    likes: Number(raw.likesCount ?? raw.likes ?? 0),
    liked: Boolean(raw.viewerHasLiked ?? raw.isLiked ?? raw.liked),
    commentsCount: Number(raw.commentsCount ?? 0),
    reposts: Number(raw.repostsCount ?? raw.reposts ?? 0),
    shares: Number(raw.sharesCount ?? raw.shares ?? 0),
    comments: Array.isArray(raw.comments) ? (raw.comments as FeedPost['comments']) : [],
    ...toEngagementControls(raw),
  };
}

export function useFeedController() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const authUser = useAppSelector((s) => s.auth.user);
  const {
    stories,
    posts,
    requests,
    popularProfiles,
    buzzItems,
    activeStoryIndex,
    activePostModalId,
    activeExtraPost,
    commentInput,
    likedOverrides,
    deletedPostIds,
    followedOverrides,
    acceptedRequestIds,
    declinedRequestIds,
    extraCommentsByPostId,
  } = useAppSelector((s) => s.feed);

  const {
    data: homeFeedData,
    isFetching: isFeedLoading,
    isError: isFeedError,
    refetch: refetchFeed,
  } = useGetHomeFeedQuery(undefined, { skip: !isAuthenticated });
  const { data: storiesData } = useGetStoriesQuery(undefined, { skip: !isAuthenticated });
  const { data: incomingReqData } = useGetIncomingRequestsQuery(undefined, { skip: !isAuthenticated });
  const { data: globalPulseData } = useGetGlobalPulseFeedQuery(undefined, { skip: !isAuthenticated });
  const { data: exploreFeedData } = useGetExploreFeedQuery(undefined, { skip: !isAuthenticated });
  const { data: followingData } = useGetFollowingListQuery(authUser?.id || '', {
    skip: !isAuthenticated || !authUser?.id,
  });
  const { data: suggestionsData } = useGetSocialSuggestionsQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [syncFeedLike] = useSyncFeedLikeMutation();
  const [syncFeedComment] = useSyncFeedCommentMutation();
  const [syncFollowProfile] = useSyncFollowProfileMutation();
  const [respondNotification] = useRespondNotificationMutation();
  const [fetchPostMetrics] = useGetPostMetricsMutation();
  const [metricsByPostId, setMetricsByPostId] = useState<
    Record<
      string,
      {
        likesCount?: number;
        commentsCount?: number;
        sharesCount?: number;
        savesCount?: number;
        isLiked?: boolean;
        isSaved?: boolean;
      }
    >
  >({});

  const homePostIdsKey = useMemo(() => {
    const raw = Array.isArray(homeFeedData?.posts)
      ? (homeFeedData.posts as Array<Record<string, unknown>>)
      : [];
    return raw
      .filter((p) => String(p.type || '').toLowerCase() !== 'story')
      .map((p) => String(p.id || ''))
      .filter(Boolean)
      .join(',');
  }, [homeFeedData]);

  useEffect(() => {
    if (!isAuthenticated || !homePostIdsKey) return;
    const postIds = homePostIdsKey.split(',').filter(Boolean);
    if (postIds.length === 0) return;
    void fetchPostMetrics({ postIds })
      .unwrap()
      .then((res) => {
        if (res?.metrics && typeof res.metrics === 'object') {
          setMetricsByPostId((prev) => ({
            ...prev,
            ...(res.metrics as typeof prev),
          }));
        }
      })
      .catch(() => undefined);
  }, [fetchPostMetrics, homePostIdsKey, isAuthenticated]);

  const mergedPosts = useMemo(() => {
    const apiPosts = Array.isArray(homeFeedData?.posts)
      ? (homeFeedData.posts as Array<Record<string, unknown>>)
          .filter((raw) => String(raw.type || '').toLowerCase() !== 'story')
          .map(mapApiPost)
          .filter((p) => p.id)
      : [];
    const seen = new Set(apiPosts.map((p) => p.id));
    const combined = [...apiPosts, ...posts.filter((p) => !seen.has(p.id))];
    return combined
      .filter((p) => !deletedPostIds[p.id])
      .map((p) => {
        const m = metricsByPostId[p.id];
        const baseLikes = m?.likesCount !== undefined ? Number(m.likesCount) : p.likes;
        const baseLiked = typeof m?.isLiked === 'boolean' ? m.isLiked : p.liked;
        const baseSaved = typeof m?.isSaved === 'boolean' ? m.isSaved : p.saved;
        const baseCommentsCount =
          m?.commentsCount !== undefined ? Number(m.commentsCount) : p.commentsCount;
        const baseShares = m?.sharesCount !== undefined ? Number(m.sharesCount) : p.shares;
        const hasLikeOverride = p.id in likedOverrides;
        const nextLiked = hasLikeOverride ? Boolean(likedOverrides[p.id]) : baseLiked;
        const likeDelta = hasLikeOverride && nextLiked !== baseLiked ? (nextLiked ? 1 : -1) : 0;
        const extraComments = extraCommentsByPostId[p.id] || [];
        return {
          ...p,
          liked: nextLiked,
          saved: baseSaved,
          likes: Math.max(0, baseLikes + likeDelta),
          commentsCount: baseCommentsCount + extraComments.length,
          shares: baseShares,
          comments: [...extraComments, ...(p.comments || [])],
        };
      });
  }, [deletedPostIds, extraCommentsByPostId, homeFeedData, likedOverrides, metricsByPostId, posts]);

  const mergedStories = useMemo(() => {
    const apiStories = Array.isArray(storiesData?.stories)
      ? (storiesData.stories as Array<Record<string, unknown>>).map((s): StoryItem => {
          const authorObj = (s.author as Record<string, unknown> | undefined) ?? {};
          const media = Array.isArray(s.media) ? (s.media as Array<Record<string, unknown>>) : [];
          return {
            id: String(s.id || ''),
            authorId: String(authorObj.id || s.author_id || s.authorId || s.user_id || s.userId || ''),
            name: String(authorObj.name || authorObj.username || 'Story'),
            username: String(authorObj.username || ''),
            location: String(s.location || ''),
            count: '1 New',
            time:
              s.created_at || s.createdAt
                ? new Date(String(s.created_at || s.createdAt)).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Just now',
            image: resolveMediaUrl(
              String(
                media[0]?.cdn_url ||
                  media[0]?.cdnUrl ||
                  media[0]?.url ||
                  media[0]?.thumbnail_url ||
                  s.mediaUrl ||
                  s.url ||
                  ''
              ),
              true
            ),
            avatar: resolveMediaUrl(String(authorObj.avatar || ''), true),
            verified: Boolean(authorObj.isVerified ?? false),
            viewsCount: Number(s.viewsCount ?? s.views_count ?? 0),
            viewersCount: Number(s.viewersCount ?? s.viewsCount ?? s.views_count ?? 0),
            viewers: Array.isArray(s.viewers)
              ? (s.viewers as StoryItem['viewers'])
              : undefined,
          };
        })
      : [];
    const seen = new Set(apiStories.map((s) => s.id));
    const combined = [...apiStories, ...stories.filter((s) => !seen.has(s.id))];

    // Group multiple stories from the same user into a single story tab/bubble
    const groupedMap = new Map<string, StoryItem>();
    for (const st of combined) {
      const groupKey = (st.authorId || st.name).trim().toLowerCase();
      const slide = {
        id: st.id,
        image: st.image,
        time: st.time,
        location: st.location,
      };
      const existing = groupedMap.get(groupKey);
      if (!existing) {
        groupedMap.set(groupKey, {
          ...st,
          slides: [slide],
        });
      } else {
        const nextSlides = [...(existing.slides ?? []), slide];
        groupedMap.set(groupKey, {
          ...existing,
          count: `${nextSlides.length} New`,
          slides: nextSlides,
        });
      }
    }
    const grouped = Array.from(groupedMap.values());
    const myId = authUser?.id;
    const myName = authUser?.name?.trim().toLowerCase();
    const myUsername = authUser?.username?.trim().toLowerCase();
    const isOwn = (st: StoryItem) =>
      Boolean(myId && st.authorId === myId) ||
      Boolean(myName && st.name.trim().toLowerCase() === myName) ||
      Boolean(myUsername && st.name.trim().toLowerCase() === myUsername);
    const ownStories = grouped.filter(isOwn);
    const otherStories = grouped.filter((st) => !isOwn(st));
    return [...ownStories, ...otherStories];
  }, [authUser, stories, storiesData]);

  const mergedRequests = useMemo(() => {
    const apiReqs = Array.isArray(incomingReqData?.requests)
      ? (incomingReqData.requests as Array<Record<string, unknown>>).map((r): FollowRequest => {
          const fromUser = (r.fromUser as Record<string, unknown> | undefined) ?? r;
          return {
            id: String(r.id || r.requestId || ''),
            userId: String(fromUser.id || r.fromUserId || ''),
            name: String(fromUser.name || fromUser.username || 'User'),
            avatar: resolveMediaUrl(String(fromUser.avatar || ''), true),
            subtitle: 'Requested to follow you',
            action: 'Follow back',
          };
        })
      : [];
    const seen = new Set(apiReqs.map((r) => r.id));
    return [...apiReqs, ...requests.filter((r) => !seen.has(r.id))]
      .filter((r) => !declinedRequestIds[r.id])
      .map((r) =>
        acceptedRequestIds[r.id] ? { ...r, status: 'accepted', accepted: true } : r
      );
  }, [acceptedRequestIds, declinedRequestIds, incomingReqData, requests]);

  const mergedBuzzItems = useMemo(() => {
    const pulsePosts = Array.isArray(globalPulseData?.posts)
      ? (globalPulseData.posts as Array<Record<string, unknown>>)
      : [];
    const explorePosts = Array.isArray(exploreFeedData?.posts)
      ? (exploreFeedData.posts as Array<Record<string, unknown>>)
      : [];

    const mapBuzzList = (list: Array<Record<string, unknown>>): BuzzItem[] =>
      list
        .map((p): BuzzItem | null => {
          const media = Array.isArray(p.media) ? (p.media as Array<Record<string, unknown>>) : [];
          const firstMedia = media[0];
          const isVideo =
            String(firstMedia?.kind || '') === 'video' ||
            /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(
              String(firstMedia?.cdn_url || firstMedia?.url || '')
            );
          const rawUrl = isVideo
            ? String(firstMedia?.thumbnail_url || firstMedia?.thumbnailUrl || '')
            : String(
                firstMedia?.thumbnail_url ||
                  firstMedia?.thumbnailUrl ||
                  firstMedia?.cdn_url ||
                  firstMedia?.cdnUrl ||
                  firstMedia?.url ||
                  p.mediaUrl ||
                  ''
              );
          if (!rawUrl.trim()) return null;
          const img = resolveMediaUrl(rawUrl, false);
          if (!img) return null;
          const category =
            typeof p.category === 'string' && p.category.trim() ? p.category.trim() : undefined;
          return {
            id: String(p.id || ''),
            image: img,
            alt: String(p.caption || 'Buzz highlight'),
            category,
            liked: Boolean(p.viewerHasLiked ?? p.isLiked ?? p.liked),
            saved: Boolean(p.viewerHasSaved ?? p.isSaved ?? p.saved),
          };
        })
        .filter((x): x is BuzzItem => x !== null);

    const primaryBuzz = mapBuzzList(pulsePosts);
    const apiBuzz = primaryBuzz.length > 0 ? primaryBuzz : mapBuzzList(explorePosts);
    const seen = new Set(apiBuzz.map((b) => b.id));
    return [...apiBuzz, ...buzzItems.filter((b) => !seen.has(b.id))];
  }, [buzzItems, exploreFeedData, globalPulseData]);

  const mergedPopularProfiles: PopularProfile[] = useMemo(() => {
    const followingIds = new Set(
      (Array.isArray(followingData?.following) ? followingData.following : []).map((u) =>
        String((u as Record<string, unknown>).id || '')
      )
    );
    if (popularProfiles.length > 0) {
      return popularProfiles.map((p) => ({
        ...p,
        following:
          p.id in followedOverrides
            ? Boolean(followedOverrides[p.id])
            : followingIds.has(p.id) || p.following,
      }));
    }
    const rawSuggestions = suggestionsData?.suggestions ?? suggestionsData?.users ?? [];
    if (Array.isArray(rawSuggestions) && rawSuggestions.length > 0) {
      return rawSuggestions
        .filter((u) => u.id && u.id !== authUser?.id)
        .map((u) => ({
          id: u.id,
          name: String(u.name || u.username || 'Creator'),
          avatar: resolveMediaUrl(String(u.avatar || ''), true),
          verified: Boolean(u.isVerified ?? u.verified ?? false),
          followers: u.username ? `@${u.username}` : 'Creator',
          following:
            u.id in followedOverrides
              ? Boolean(followedOverrides[u.id])
              : followingIds.has(u.id),
        }));
    }
    const rawList = [
      ...(Array.isArray(homeFeedData?.posts) ? homeFeedData.posts : []),
      ...(Array.isArray(globalPulseData?.posts) ? globalPulseData.posts : []),
    ] as Array<Record<string, unknown>>;
    const byId = new Map<string, PopularProfile>();
    for (const p of rawList) {
      const a = (p.author as Record<string, unknown> | undefined) ?? {};
      const id = String(a.id || p.authorId || '');
      if (!id || id === authUser?.id || byId.has(id)) continue;
      const baseFollowing = followingIds.has(id) || Boolean(a.isFollowing ?? false);
      byId.set(id, {
        id,
        name: String(a.name || a.username || 'Creator'),
        avatar: resolveMediaUrl(String(a.avatar || ''), true),
        verified: Boolean(a.isVerified ?? false),
        followers: String(a.followersCount ? `${a.followersCount} followers` : 'Creator'),
        following: id in followedOverrides ? Boolean(followedOverrides[id]) : baseFollowing,
      });
    }
    return Array.from(byId.values());
  }, [authUser?.id, followedOverrides, followingData, globalPulseData, homeFeedData, popularProfiles, suggestionsData]);

  const activePostModal =
    activeExtraPost ??
    (activePostModalId ? mergedPosts.find((p) => p.id === activePostModalId) ?? null : null);

  const handleToggleLike = useCallback(
    (postId: string) => {
      const target = mergedPosts.find((p) => p.id === postId);
      const wasLiked = Boolean(target?.liked);
      dispatch(toggleLikePost({ postId, wasLiked }));
      void syncFeedLike({ postId, unlike: wasLiked })
        .unwrap()
        .then((res) => {
          const r = res as { likesCount?: number } | undefined;
          if (typeof r?.likesCount === 'number') {
            setMetricsByPostId((prev) => ({
              ...prev,
              [postId]: {
                ...prev[postId],
                likesCount: r.likesCount,
                isLiked: !wasLiked,
              },
            }));
          }
        })
        .catch((error: unknown) => {
          dispatch(toggleLikePost({ postId, wasLiked: !wasLiked }));
          toast.error(errorMessage(error, 'Could not update your like'));
        });
    },
    [dispatch, mergedPosts, syncFeedLike]
  );

  const handleAddComment = useCallback(
    (postId: string) => {
      const text = commentInput.trim();
      if (!text) return;
      const id = `c-${Date.now()}`;
      dispatch(
        addCommentToPost({
          postId,
          id,
          text,
          author: authUser?.name || authUser?.username || 'You',
          avatar: authUser?.avatar || '',
        })
      );
      void runAction(syncFeedComment({ postId, text }), '', 'Could not post your comment').then((ok) => {
        if (!ok) dispatch(undoComment({ postId, id, text }));
      });
    },
    [authUser?.avatar, authUser?.name, authUser?.username, commentInput, dispatch, syncFeedComment]
  );

  const handleToggleFollow = useCallback(
    (profileId: string) => {
      const target = mergedPopularProfiles.find((p) => p.id === profileId);
      const wasFollowing = Boolean(target?.following);
      dispatch(toggleFollowProfile({ profileId, wasFollowing }));
      void runOrUndo(
        syncFollowProfile({ profileId, unfollow: wasFollowing }),
        () => dispatch(toggleFollowProfile({ profileId, wasFollowing: !wasFollowing })),
        wasFollowing ? 'Could not unfollow this profile' : 'Could not follow this profile'
      );
    },
    [dispatch, mergedPopularProfiles, syncFollowProfile]
  );

  const handleAcceptRequest = useCallback(
    (id: string) => {
      void runAction(
        respondNotification({ notificationId: id, accept: true }),
        '',
        'Could not accept this request'
      ).then((ok) => {
        if (ok) dispatch(acceptRequest(id));
      });
    },
    [dispatch, respondNotification]
  );

  const handleDeclineRequest = useCallback(
    (id: string) => {
      void runAction(
        respondNotification({ notificationId: id, accept: false }),
        '',
        'Could not decline this request'
      ).then((ok) => {
        if (ok) dispatch(declineRequest(id));
      });
    },
    [dispatch, respondNotification]
  );

  return {
    stories: mergedStories,
    posts: mergedPosts,
    isFeedLoading,
    isFeedError,
    refetchFeed,
    requests: mergedRequests,
    popularProfiles: mergedPopularProfiles,
    buzzItems: mergedBuzzItems,
    activeStoryIndex,
    setActiveStoryIndex: (idx: number | null) => dispatch(setActiveStoryIndex(idx)),
    activePostModal,
    setActivePostModal: (post: FeedPost | null) => dispatch(setActivePostModal(post)),
    commentInput,
    setCommentInput: (val: string) => dispatch(setCommentInput(val)),
    toggleLikePost: handleToggleLike,
    addComment: handleAddComment,
    acceptRequest: handleAcceptRequest,
    declineRequest: handleDeclineRequest,
    toggleFollowProfile: handleToggleFollow,
  };
}
