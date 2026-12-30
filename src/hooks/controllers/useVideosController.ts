/**
 * @module hooks/controllers/useVideosController.ts
 * Controller hook managing Videos (Shorts & Vision) state, live API queries, and engagement actions.
 */
import { useCallback, useMemo, useState } from 'react';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import {
  useGetVideosShortsQuery,
  useGetVisionContinueWatchingQuery,
  useGetVisionLongVideosQuery,
  useGetVisionVideosQuery,
  useIncrementPostViewMutation,
  useSyncFollowProfileMutation,
  useSyncShortLikeMutation,
  useSyncToggleSaveVideoMutation,
} from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  nextShort,
  prevShort,
  setVideosMode,
  setVisionCategory,
  setWatchingVideo,
  toggleAutoplay,
  toggleFollowCreator,
  toggleSaveVideo,
  toggleSubscribe,
} from '@/store/slices/videosSlice';
import { formatTimeAgo, runAction, toEngagementControls, runOrUndo } from '@/utils/apiShapes';
import { toPostAudio } from '@/utils/postAudio';
import type { VisionVideo } from '@/types';

export function useVideosController() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const {
    mode,
    shorts,
    currentShortIndex,
    visionCategory,
    visionVideos: allVisionVideos,
    categories,
    watchingVideo,
    followedCreators,
    subscribedCreators,
    savedVideos,
    autoplay,
  } = useAppSelector((s) => s.videos);

  const { data: shortsData } = useGetVideosShortsQuery(undefined, { skip: !isAuthenticated });
  const { data: visionData } = useGetVisionVideosQuery(
    visionCategory === 'All' || visionCategory === 'For you'
      ? undefined
      : { category: visionCategory },
    { skip: !isAuthenticated }
  );
  const { data: longVisionData } = useGetVisionLongVideosQuery(
    visionCategory === 'All' || visionCategory === 'For you'
      ? undefined
      : { category: visionCategory },
    { skip: !isAuthenticated }
  );
  const { data: continueWatchingData } = useGetVisionContinueWatchingQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [syncShortLike] = useSyncShortLikeMutation();
  /** What the viewer last chose, until the server's list says the same. */
  const [likeChoices, setLikeChoices] = useState<Record<string, boolean>>({});
  const [syncSaveVideo] = useSyncToggleSaveVideoMutation();
  const [syncFollowProfile] = useSyncFollowProfileMutation();
  const [incrementPostView] = useIncrementPostViewMutation();

  const mergedShorts = useMemo(() => {
    const apiShorts = Array.isArray(shortsData?.shorts)
      ? (shortsData.shorts as Array<Record<string, unknown>>).map((s) => {
          const author = (s.author as Record<string, unknown> | undefined) ?? {};
          const media = Array.isArray(s.media) ? (s.media as Array<Record<string, unknown>>) : [];
          const rawHlsUrl = String(media[0]?.hls_url || media[0]?.hlsUrl || '');
          const rawDirectUrl = String(
            media[0]?.cdn_url || media[0]?.cdnUrl || media[0]?.url || ''
          );
          const rawMediaUrl = rawHlsUrl || rawDirectUrl;
          const isVideoStream =
            String(media[0]?.media_type || media[0]?.type || '').toLowerCase() === 'video' ||
            String(media[0]?.type || '').startsWith('video') ||
            /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(rawMediaUrl);
          const thumbRaw = isVideoStream
            ? String(media[0]?.thumbnail_url || media[0]?.thumbnailUrl || '')
            : String(
                media[0]?.thumbnail_url ||
                  media[0]?.thumbnailUrl ||
                  media[0]?.cdn_url ||
                  media[0]?.cdnUrl ||
                  media[0]?.url ||
                  ''
              );
          return {
            id: String(s.id || ''),
            creatorId: String(author.id || s.authorId || s.author_id || '') || undefined,
            creator: String(author.name || author.username || 'Creator'),
            avatar: resolveMediaUrl(String(author.avatar || ''), true),
            verified: Boolean(author.isVerified ?? false),
            image: resolveMediaUrl(thumbRaw, false),
            streamUrl: isVideoStream ? resolveMediaUrl(rawMediaUrl) : undefined,
            fallbackUrl:
              isVideoStream && rawDirectUrl && rawDirectUrl !== rawMediaUrl
                ? resolveMediaUrl(rawDirectUrl)
                : undefined,
            discImage: resolveMediaUrl(String(author.avatar || ''), true),
            caption: String(s.caption || ''),
            hashtag: String(s.caption || '').match(/#[a-zA-Z0-9_]+/g)?.join(' ') || '#INFLIQ',
            likes: Number(s.likesCount ?? 0),
            liked: Boolean(s.viewerHasLiked ?? s.isLiked ?? false),
            comments: Number(s.commentsCount ?? 0),
            reposts: Number(s.repostsCount ?? 0),
            reposted: Boolean(s.viewerHasReposted ?? s.isReposted),
            audio: toPostAudio(s),
            shares: Number(s.sharesCount ?? 0),
            ...toEngagementControls(s),
          };
        })
      : [];
    const seen = new Set(apiShorts.map((x) => x.id));
    return [...apiShorts, ...shorts.filter((x) => !seen.has(x.id))].map((short) => {
      const liked = likeChoices[short.id] ?? short.liked;
      return { ...short, liked, likes: short.likes + Number(liked) - Number(short.liked) };
    });
  }, [likeChoices, shorts, shortsData]);

  const currentShort = mergedShorts[currentShortIndex] || mergedShorts[0];

  const filteredVisionVideos = useMemo(() => {
    const rawVision = [
      ...(Array.isArray(longVisionData?.videos) ? longVisionData.videos : []),
      ...(Array.isArray(visionData?.videos) ? visionData.videos : []),
    ];
    const seenApiIds = new Set<string>();
    const apiVision: VisionVideo[] = [];
    for (const v of rawVision as Array<Record<string, unknown>>) {
      const id = String(v.id || '');
      if (!id || seenApiIds.has(id)) continue;
      seenApiIds.add(id);
      const author = (v.author as Record<string, unknown> | undefined) ?? {};
      const playback = v.playback as Record<string, unknown> | null | undefined;
      const media = Array.isArray(v.media)
        ? (v.media as Array<Record<string, unknown>>)
        : playback
          ? [{ ...playback, media_type: 'video' } as Record<string, unknown>]
          : [];
      const rawHls = String(
        media[0]?.hls_url || media[0]?.hlsUrl || v.hlsUrl || v.hls_url || ''
      );
      const rawDirect = String(
        media[0]?.cdn_url ||
          media[0]?.cdnUrl ||
          media[0]?.url ||
          v.videoUrl ||
          v.video_url ||
          v.cdnUrl ||
          v.cdn_url ||
          ''
      );
      const rawStream = rawHls || rawDirect;
      const isVideoStream =
        String(media[0]?.media_type || media[0]?.type || '').toLowerCase() === 'video' ||
        /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(rawStream);
      const thumbRaw = isVideoStream
        ? String(
            media[0]?.thumbnail_url ||
              media[0]?.thumbnailUrl ||
              v.thumbnailUrl ||
              v.thumbnail_url ||
              ''
          )
        : String(
            media[0]?.thumbnail_url ||
              media[0]?.thumbnailUrl ||
              v.thumbnailUrl ||
              v.thumbnail_url ||
              media[0]?.cdn_url ||
              media[0]?.cdnUrl ||
              media[0]?.url ||
              ''
          );
      const durSec = Number(v.durationSeconds ?? v.duration_seconds ?? media[0]?.duration_seconds ?? 0);
      const formattedDuration =
        v.duration
          ? String(v.duration)
          : durSec > 0
            ? `${Math.floor(durSec / 60)}:${String(Math.floor(durSec % 60)).padStart(2, '0')}`
            : '';
      const viewsNum = Number(v.viewsCount ?? v.views_count ?? 0);
      apiVision.push({
        id,
        title: String(v.title || v.caption || 'Vision Video'),
        creatorId: String(author.id || v.authorId || v.author_id || '') || undefined,
        creator: String(author.name || author.username || 'Creator'),
        verified: Boolean(author.isVerified ?? false),
        avatar: resolveMediaUrl(String(author.avatar || ''), true),
        thumbnail: resolveMediaUrl(thumbRaw, false),
        duration: formattedDuration,
        failed: playback?.status === 'failed',
        views: viewsNum === 1 ? '1 view' : `${viewsNum} views`,
        age:
          v.created_at || v.createdAt
            ? formatTimeAgo(v.created_at || v.createdAt)
            : 'Just now',
        category: String(v.category || 'All'),
        description: String(v.caption || v.description || ''),
        subscribers: String(author.followersCount ? `${author.followersCount} followers` : ''),
        likes: String(v.likesCount ?? 0),
        tags: Array.isArray(v.tags) ? v.tags.map(String) : [],
        ...toEngagementControls(v),
        streamUrl: rawStream ? resolveMediaUrl(rawStream) : undefined,
        fallbackUrl: rawDirect && rawDirect !== rawStream ? resolveMediaUrl(rawDirect) : undefined,
      });
    }
    const seen = new Set(apiVision.map((x) => x.id));
    const combined = [...apiVision, ...allVisionVideos.filter((x) => !seen.has(x.id))];
    if (visionCategory === 'All' || visionCategory === 'For you') return combined;
    return combined.filter((v) => v.category === visionCategory);
  }, [allVisionVideos, longVisionData, visionCategory, visionData]);

  const handleLikeShort = useCallback(
    (id: string) => {
      const wasLiked = Boolean(mergedShorts.find((s) => s.id === id)?.liked);
      setLikeChoices((prev) => ({ ...prev, [id]: !wasLiked }));
      void runAction(
        syncShortLike({ shortId: id, unlike: wasLiked }),
        '',
        'Could not update your like'
      ).then((ok) => {
        if (!ok) setLikeChoices((prev) => ({ ...prev, [id]: wasLiked }));
      });
    },
    [mergedShorts, syncShortLike]
  );

  const handleToggleSaveVideo = useCallback(
    (id: string) => {
      const alreadySaved = Boolean(savedVideos[id]);
      dispatch(toggleSaveVideo(id));
      void runOrUndo(
        syncSaveVideo({ videoId: id, unsave: alreadySaved }),
        () => dispatch(toggleSaveVideo(id)),
        'Could not update saved videos'
      );
    },
    [dispatch, savedVideos, syncSaveVideo]
  );

  const handleFollowCreator = useCallback(
    (creator: string) => {
      const alreadyFollowing = Boolean(followedCreators[creator]);
      const creatorId = mergedShorts.find((s) => s.creator === creator)?.creatorId;
      dispatch(toggleFollowCreator(creator));
      if (creatorId) {
        void runOrUndo(
          syncFollowProfile({ profileId: creatorId, unfollow: alreadyFollowing }),
          () => dispatch(toggleFollowCreator(creator)),
          'Could not update this creator'
        );
      }
    },
    [dispatch, followedCreators, mergedShorts, syncFollowProfile]
  );

  const handleSubscribe = useCallback(
    (creator: string) => {
      const alreadySubscribed = Boolean(subscribedCreators[creator]);
      const creatorId = [watchingVideo, ...filteredVisionVideos].find(
        (v) => v?.creator === creator
      )?.creatorId;
      dispatch(toggleSubscribe(creator));
      if (creatorId) {
        void runOrUndo(
          syncFollowProfile({ profileId: creatorId, unfollow: alreadySubscribed }),
          () => dispatch(toggleSubscribe(creator)),
          'Could not update this creator'
        );
      }
    },
    [dispatch, filteredVisionVideos, subscribedCreators, syncFollowProfile, watchingVideo]
  );

  const handleSetWatchingVideo = useCallback(
    (video: VisionVideo | null) => {
      dispatch(setWatchingVideo(video));
      if (video?.id) {
        void incrementPostView({ postId: video.id });
      }
    },
    [dispatch, incrementPostView]
  );

  return {
    mode,
    setMode: (next: 'shorts' | 'vision') => dispatch(setVideosMode(next)),
    shorts: mergedShorts,
    currentShort,
    currentShortIndex,
    nextShort: () => dispatch(nextShort(mergedShorts.length)),
    prevShort: () => dispatch(prevShort(mergedShorts.length)),
    toggleLikeShort: handleLikeShort,
    followedCreators,
    toggleFollowCreator: handleFollowCreator,
    categories,
    visionCategories: categories,
    visionCategory,
    setVisionCategory: (cat: string) => dispatch(setVisionCategory(cat)),
    visionVideos: filteredVisionVideos,
    filteredVisionVideos,
    continueWatchingVideos: Array.isArray(continueWatchingData?.videos)
      ? continueWatchingData.videos
      : [],
    allVisionVideos,
    watchingVideo,
    setWatchingVideo: handleSetWatchingVideo,
    subscribedCreators,
    toggleSubscribe: handleSubscribe,
    savedVideos,
    toggleSaveVideo: handleToggleSaveVideo,
    autoplay,
    toggleAutoplay: () => dispatch(toggleAutoplay()),
  };
}
