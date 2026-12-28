/**
 * @module controllers/useFeedController.ts
 * Controller hook managing Feed state, live API hydration, side effects, and engagement actions.
 */
import { useCallback, useMemo } from 'react';
import { resolveMediaUrl } from '../lib/mediaUrl';
import {
  useGetGlobalPulseFeedQuery,
  useGetHomeFeedQuery,
  useGetIncomingRequestsQuery,
  useGetFollowingListQuery,
  useGetStoriesQuery,
  useRespondNotificationMutation,
  useSyncFeedCommentMutation,
  useSyncFeedLikeMutation,
  useSyncFollowProfileMutation,
} from '../services/infliqApi';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  acceptRequest,
  addCommentToPost,
  declineRequest,
  setActivePostModal,
  setActiveStoryIndex,
  setCommentInput,
  setMobileFeedMode,
  toggleFollowProfile,
  toggleLikePost,
} from '../store/slices/feedSlice';
import type { BuzzItem, FeedPost, FollowRequest, PopularProfile, StoryItem } from '../types';

function mapApiPost(raw: Record<string, unknown>): FeedPost {
  const authorObj = (raw.author as Record<string, unknown> | undefined) ?? {};
  const mediaList = Array.isArray(raw.media) ? (raw.media as Array<Record<string, unknown>>) : [];
  const images = mediaList
    .map((m) =>
      resolveMediaUrl(String(m.cdn_url || m.cdnUrl || m.url || m.thumbnail_url || m.thumbnailUrl || ''))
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
    verified: Boolean(authorObj.isVerified ?? authorObj.verified ?? raw.verified),
    avatar: resolveMediaUrl(String(authorObj.avatar || raw.authorAvatar || ''), true),
    timeAgo: String(
      raw.timeAgo ||
        (raw.created_at || raw.createdAt
          ? new Date(String(raw.created_at || raw.createdAt)).toLocaleDateString()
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
    caption,
    hashtags,
    likes: Number(raw.likesCount ?? raw.likes ?? 0),
    liked: Boolean(raw.viewerHasLiked ?? raw.liked),
    commentsCount: Number(raw.commentsCount ?? 0),
    reposts: Number(raw.repostsCount ?? raw.reposts ?? 0),
    shares: Number(raw.sharesCount ?? raw.shares ?? 0),
    comments: Array.isArray(raw.comments) ? (raw.comments as FeedPost['comments']) : [],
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
    mobileFeedMode,
    likedOverrides,
    deletedPostIds,
    followedOverrides,
    acceptedRequestIds,
    declinedRequestIds,
    extraCommentsByPostId,
  } = useAppSelector((s) => s.feed);

  const { data: homeFeedData } = useGetHomeFeedQuery(undefined, { skip: !isAuthenticated });
  const { data: storiesData } = useGetStoriesQuery(undefined, { skip: !isAuthenticated });
  const { data: incomingReqData } = useGetIncomingRequestsQuery(undefined, { skip: !isAuthenticated });
  const { data: globalPulseData } = useGetGlobalPulseFeedQuery(undefined, { skip: !isAuthenticated });
  const { data: followingData } = useGetFollowingListQuery(authUser?.id || '', {
    skip: !isAuthenticated || !authUser?.id,
  });

  const [syncFeedLike] = useSyncFeedLikeMutation();
  const [syncFeedComment] = useSyncFeedCommentMutation();
  const [syncFollowProfile] = useSyncFollowProfileMutation();
  const [respondNotification] = useRespondNotificationMutation();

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
        const hasLikeOverride = p.id in likedOverrides;
        const nextLiked = hasLikeOverride ? Boolean(likedOverrides[p.id]) : p.liked;
        const likeDelta = hasLikeOverride && nextLiked !== p.liked ? (nextLiked ? 1 : -1) : 0;
        const extraComments = extraCommentsByPostId[p.id] || [];
        return {
          ...p,
          liked: nextLiked,
          likes: Math.max(0, p.likes + likeDelta),
          commentsCount: p.commentsCount + extraComments.length,
          comments: [...extraComments, ...(p.comments || [])],
        };
      });
  }, [deletedPostIds, extraCommentsByPostId, homeFeedData, likedOverrides, posts]);

  const mergedStories = useMemo(() => {
    const apiStories = Array.isArray(storiesData?.stories)
      ? (storiesData.stories as Array<Record<string, unknown>>).map((s): StoryItem => {
          const authorObj = (s.author as Record<string, unknown> | undefined) ?? {};
          const media = Array.isArray(s.media) ? (s.media as Array<Record<string, unknown>>) : [];
          return {
            id: String(s.id || ''),
            authorId: String(authorObj.id || s.authorId || ''),
            name: String(authorObj.name || authorObj.username || 'Story'),
            location: String(s.location || 'Live'),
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
    return Array.from(groupedMap.values());
  }, [stories, storiesData]);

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
    const apiBuzz: BuzzItem[] = pulsePosts
      .map((p) => {
        const media = Array.isArray(p.media) ? (p.media as Array<Record<string, unknown>>) : [];
        const img = resolveMediaUrl(
          String(
            media[0]?.cdn_url ||
              media[0]?.cdnUrl ||
              media[0]?.url ||
              media[0]?.thumbnail_url ||
              media[0]?.thumbnailUrl ||
              p.mediaUrl ||
              ''
          ),
          true
        );
        if (!img) return null;
        return {
          id: String(p.id || ''),
          image: img,
          alt: String(p.caption || 'Buzz highlight'),
        };
      })
      .filter((x): x is BuzzItem => x !== null);
    const seen = new Set(apiBuzz.map((b) => b.id));
    return [...apiBuzz, ...buzzItems.filter((b) => !seen.has(b.id))];
  }, [buzzItems, globalPulseData]);

  const mergedPopularProfiles = useMemo(() => {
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
  }, [authUser?.id, followedOverrides, followingData, globalPulseData, homeFeedData, popularProfiles]);

  const activePostModal =
    activeExtraPost ??
    (activePostModalId ? mergedPosts.find((p) => p.id === activePostModalId) ?? null : null);

  const handleToggleLike = useCallback(
    (postId: string) => {
      const target = mergedPosts.find((p) => p.id === postId);
      const wasLiked = Boolean(target?.liked);
      dispatch(toggleLikePost({ postId, wasLiked }));
      void syncFeedLike({ postId, unlike: wasLiked });
    },
    [dispatch, mergedPosts, syncFeedLike]
  );

  const handleAddComment = useCallback(
    (postId: string) => {
      const text = commentInput.trim();
      if (!text) return;
      dispatch(
        addCommentToPost({
          postId,
          text,
          author: authUser?.name || authUser?.username || 'You',
          avatar: authUser?.avatar || '',
        })
      );
      void syncFeedComment({ postId, text });
    },
    [authUser?.avatar, authUser?.name, authUser?.username, commentInput, dispatch, syncFeedComment]
  );

  const handleToggleFollow = useCallback(
    (profileId: string) => {
      const target = mergedPopularProfiles.find((p) => p.id === profileId);
      const wasFollowing = Boolean(target?.following);
      dispatch(toggleFollowProfile({ profileId, wasFollowing }));
      void syncFollowProfile({ profileId, unfollow: wasFollowing });
    },
    [dispatch, mergedPopularProfiles, syncFollowProfile]
  );

  const handleAcceptRequest = useCallback(
    (id: string) => {
      dispatch(acceptRequest(id));
      void respondNotification({ notificationId: id, accept: true });
    },
    [dispatch, respondNotification]
  );

  const handleDeclineRequest = useCallback(
    (id: string) => {
      dispatch(declineRequest(id));
      void respondNotification({ notificationId: id, accept: false });
    },
    [dispatch, respondNotification]
  );

  return {
    stories: mergedStories,
    posts: mergedPosts,
    requests: mergedRequests,
    popularProfiles: mergedPopularProfiles,
    buzzItems: mergedBuzzItems,
    activeStoryIndex,
    setActiveStoryIndex: (idx: number | null) => dispatch(setActiveStoryIndex(idx)),
    activePostModal,
    setActivePostModal: (post: FeedPost | null) => dispatch(setActivePostModal(post)),
    commentInput,
    setCommentInput: (val: string) => dispatch(setCommentInput(val)),
    mobileFeedMode,
    setMobileFeedMode: (mode: 'cards' | 'carousel') => dispatch(setMobileFeedMode(mode)),
    toggleLikePost: handleToggleLike,
    addComment: handleAddComment,
    acceptRequest: handleAcceptRequest,
    declineRequest: handleDeclineRequest,
    toggleFollowProfile: handleToggleFollow,
  };
}
