/**
 * @module pages/videos/components/VisionWatchView.tsx
 * Shorts and Vision video hub view component (VisionWatchView).
 */
import { useFollow } from '@/hooks/useFollow';
import { useEffect, useMemo, useRef, useState } from 'react';
import ReactPlayer from 'react-player';
import toast from 'react-hot-toast';
import {
  ChevronLeft,
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
  Settings,
  Maximize2,
  Heart,
  MoreVertical,
  Mail,
  } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { useEngagementControls } from '@/hooks/useEngagementControls';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { mapApiComments } from '@/utils/comments';
import { PrivateAccountModal } from '@/components/common/PrivateAccountModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { asList, pick, privatePostFrom, toEngagementControls, type ApiRecord, runOrUndo, runAction } from '@/utils/apiShapes';
import { formatCompactNumber } from '@/utils/localeFormatter';
import { EngagementControlItems } from '@/components/engagement/EngagementControlItems';
import { FIGMA_ICONS } from '@/constants/media';
import {
  useDeleteFeedPostMutation,
  useGetPostCommentsQuery,
  useGetVisionVideoByIdQuery,
  useSaveVisionProgressMutation,
  useSubmitContentReportMutation,
  useSyncFeedCommentMutation,
  useSyncFeedLikeMutation,
} from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import type { useVideosController } from '@/hooks/controllers/useVideosController';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';

/** Share, Save and like buttons under the video. */
const ACTION =
  'inline-flex h-[38px] items-center gap-2 rounded-full px-4 text-[13px] font-semibold cursor-pointer sm:h-11 sm:gap-2.5 sm:text-[16px] sm:font-medium';

function seekTo(player: HTMLVideoElement | null, percent: number) {
  if (player && player.duration > 0) player.currentTime = (percent / 100) * player.duration;
}

interface VisionWatchViewProps {
  videos: ReturnType<typeof useVideosController>;
  onOpenProfile?: (userId: string, username?: string) => void;
}

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VisionWatchView({ videos, onOpenProfile }: VisionWatchViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const { isFollowing, isFollowPending, setFollowing } = useFollow();
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [hlsFailedId, setHlsFailedId] = useState<string | null>(null);
  const [playerEl, setPlayerEl] = useState<HTMLVideoElement | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [upNextFilter, setUpNextFilter] = useState('all');
  const [showFullDesc, setShowFullDesc] = useState(false);
  /** On a phone the comments stay folded into one box until tapped. */
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [likedVideo, setLikedVideo] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [sortNewest, setSortNewest] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const baseVideo = videos.watchingVideo;
  const { data: detailData, error: detailError } = useGetVisionVideoByIdQuery(baseVideo?.id || '', { skip: !baseVideo?.id });
  const detail = detailData?.video;
  const v = useMemo(() => {
    if (!baseVideo || !detail) return baseVideo;
    const media = (detail.playback as ApiRecord | undefined) ?? asList(detail.media)[0];
    const stream = pick(detail, 'hlsUrl', 'hls_url') || pick(media, 'hls_url', 'hlsUrl');
    const direct =
      pick(detail, 'videoUrl', 'video_url', 'cdnUrl', 'cdn_url') || pick(media, 'cdn_url', 'cdnUrl');
    const thumb = pick(detail, 'thumbnailUrl', 'thumbnail_url') || pick(media, 'thumbnail_url', 'thumbnailUrl');
    return {
      ...baseVideo,
      failed: baseVideo.failed || pick(media, 'status') === 'failed',
      streamUrl: baseVideo.streamUrl || resolveMediaUrl(stream || direct) || undefined,
      fallbackUrl: baseVideo.fallbackUrl || resolveMediaUrl(direct) || undefined,
      thumbnail: baseVideo.thumbnail || resolveMediaUrl(thumb),
      description: baseVideo.description || pick(detail, 'description'),
      ...toEngagementControls(detail),
    };
  }, [baseVideo, detail]);

  const { controls, toggle: toggleControl } = useEngagementControls(v);

  // The HLS element raises no error when a stream cannot start, so switch to the MP4 if nothing loads.
  const watchId = v?.id;
  const hasFallback = Boolean(v?.fallbackUrl);
  useEffect(() => {
    if (!playerEl || !watchId || !hasFallback) return;
    const timer = window.setTimeout(() => {
      if (playerEl.readyState === 0) setHlsFailedId(watchId);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [hasFallback, playerEl, watchId]);

  const { data: commentsData } = useGetPostCommentsQuery(
    { postId: v?.id || '' },
    { skip: !v?.id }
  );
  const [syncComment, { isLoading: isSending }] = useSyncFeedCommentMutation();
  const [syncFeedLike] = useSyncFeedLikeMutation();
  const [deleteVisionVideo, { isLoading: isDeleting }] = useDeleteFeedPostMutation();
  const [reportVisionVideo] = useSubmitContentReportMutation();
  const [saveVisionProgress] = useSaveVisionProgressMutation();

  const watchComments = useMemo(
    () => mapApiComments(commentsData?.comments, { rawAvatar: true }),
    [commentsData]
  );

  useEffect(() => {
    if (!isPlaying || v?.streamUrl) return;
    const id = window.setInterval(() => {
      setProgressPct((p) => (p >= 100 ? 0 : Math.min(100, p + 0.5 * playbackRate)));
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying, playbackRate, v?.streamUrl]);

  if (!v) return null;
  const hiddenPost = privatePostFrom(detailError);
  if (hiddenPost) return <PrivateAccountModal post={hiddenPost} onClose={() => videos.setWatchingVideo(null)} />;

  const creatorId = v.creatorId ?? '';
  const isSubscribed = isFollowing(creatorId);
  const isSaved = !!videos.savedVideos[v.id];
  const isOwnVideo = v.creator === authUser?.name || v.creator === authUser?.username;
  const upNextAll = (videos.visionVideos.length > 0 ? videos.visionVideos : videos.allVisionVideos).filter(
    (item) => item.id !== v.id
  );
  const upNext =
    upNextFilter === 'creator'
      ? upNextAll.filter((i) => i.creator === v.creator || i.category === v.category)
      : upNextFilter === 'category'
        ? upNextAll.filter((i) => i.category === v.category)
        : upNextAll;

  const baseLikes = Number.parseInt(String(v.likes || '0').replace(/[^0-9]/g, ''), 10) || 0;
  const displayedLikes = baseLikes + (likedVideo ? 1 : 0);
  const currentSeconds = durationSec > 0 ? (progressPct / 100) * durationSec : 0;

  const handleToggleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void el.requestFullscreen?.();
    }
  };

  return (
    <div className={`grid grid-cols-1 ${theaterMode ? 'lg:grid-cols-1' : 'lg:grid-cols-[minmax(0,936fr)_minmax(0,456fr)]'} gap-6 md:pl-2`}>
      {/* Main Video Player & Meta */}
      <div className="space-y-4">
        {/* Mobile Back trigger */}
        <button
          type="button"
          onClick={() => videos.setWatchingVideo(null)}
          className="hidden sm:inline-flex md:hidden items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#5f03ff] dark:text-slate-300 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Vision
        </button>

        {/* Player Surface */}
        <div
          ref={playerContainerRef}
          className="relative aspect-video overflow-hidden rounded-[15px] bg-black max-sm:-mx-4 max-sm:rounded-none max-sm:shadow-none"
        >
          <button
            type="button"
            onClick={() => videos.setWatchingVideo(null)}
            aria-label="Back to Vision"
            className="absolute top-3 left-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white sm:hidden cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          {v.failed ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-6 text-center text-white">
              <p className="text-sm font-semibold">This video is unavailable</p>
              <p className="text-xs text-white/70">It could not be processed after upload.</p>
            </div>
          ) : (v.streamUrl || v.fallbackUrl) ? (
            <ReactPlayer
              ref={setPlayerEl}
              src={(hlsFailedId === v.id && v.fallbackUrl) || v.streamUrl || v.fallbackUrl}
              onError={() => v.fallbackUrl && setHlsFailedId(v.id)}
              playing={isPlaying}
              muted={isMuted}
              playbackRate={playbackRate}
              light={v.thumbnail || false}
              width="100%"
              height="100%"
              onDurationChange={(e) => {
                const dur = (e.currentTarget as HTMLVideoElement | null)?.duration;
                if (dur && Number.isFinite(dur)) setDurationSec(dur);
              }}
              onTimeUpdate={(e) => {
                const el = e.currentTarget as HTMLVideoElement | null;
                if (el && el.duration > 0) {
                  setProgressPct((el.currentTime / el.duration) * 100);
                }
              }}
              onPause={(e) => {
                const el = e.currentTarget as HTMLVideoElement | null;
                if (el && el.currentTime >= 1) {
                  void saveVisionProgress({
                    id: v.id,
                    watchedSeconds: Math.floor(el.currentTime),
                    durationSeconds: durationSec ? Math.floor(durationSec) : undefined,
                  });
                }
              }}
              onEnded={() => {
                setIsPlaying(false);
                if (durationSec >= 1) {
                  void saveVisionProgress({
                    id: v.id,
                    watchedSeconds: Math.floor(durationSec),
                    durationSeconds: Math.floor(durationSec),
                  });
                }
                if (videos.autoplay && upNext[0]) {
                  videos.setWatchingVideo(upNext[0]);
                }
              }}
            />
          ) : v.thumbnail ? (
            <img
              src={v.thumbnail}
              alt={v.title}
              onClick={() => setIsPlaying((p) => !p)}
              className="h-full w-full cursor-pointer object-cover"
            />
          ) : (
            <div
              onClick={() => setIsPlaying((p) => !p)}
              className="flex h-full w-full cursor-pointer items-center justify-center bg-gradient-to-br from-[#5f03ff]/25 to-[#0b0f1a] p-8 text-center"
            >
              <p className="text-base font-semibold text-white/85">{v.title}</p>
            </div>
          )}
          {captionsOn && (
            <div className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center px-4">
              <span className="rounded-md bg-black/75 px-3 py-1 text-xs font-medium text-white">
                {v.title} — {v.creator}
              </span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-black/20 px-5 pt-3 pb-3 text-white">
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                setProgressPct(pct);
                seekTo(playerEl, pct);
              }}
              className="mb-3 h-[4px] w-full cursor-pointer bg-[#595959]"
            >
              <div
                className="relative h-full rounded-full bg-[#5f03ff] transition-[width] duration-150"
                style={{ width: `${progressPct}%` }}
              >
                <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-[#5f03ff] ring-2 ring-white" />
              </div>
            </div>
            <div className="flex items-center justify-between text-[14px] leading-6 sm:[&_svg]:h-6 sm:[&_svg]:w-6">
              <div className="flex items-center gap-4 sm:gap-5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (upNext[0]) videos.setWatchingVideo(upNext[0]);
                  }}
                  aria-label="Next video"
                  className="cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="cursor-pointer"
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <span>
                  {formatTime(currentSeconds)} / {v.duration || formatTime(durationSec)}
                </span>
              </div>
              <div className="relative flex items-center gap-4 sm:gap-[29px]">
                <button
                  type="button"
                  onClick={() => setCaptionsOn((c) => !c)}
                  aria-label="Toggle captions"
                  className={`font-bold cursor-pointer ${captionsOn ? 'text-[#b794ff]' : ''}`}
                >
                  CC
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setSpeedMenuOpen((o) => !o)}
                    aria-label="Playback settings"
                    className="cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  {speedMenuOpen && (
                    <div className="absolute right-0 bottom-7 z-30 w-28 rounded-xl border border-white/15 bg-[#161428] p-1 text-[11px] text-white shadow-xl">
                      {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setPlaybackRate(rate);
                            setSpeedMenuOpen(false);
                          }}
                          className={`block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer ${
                            playbackRate === rate ? 'font-bold text-[#b794ff]' : ''
                          }`}
                        >
                          {rate}x Speed
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setTheaterMode((t) => !t)}
                  aria-label="Toggle theater mode"
                  className="cursor-pointer"
                >
                  <span
                    className={`block h-3.5 w-4 border-2 sm:h-[21px] sm:w-[23px] ${
                      theaterMode ? 'border-[#b794ff] bg-[#b794ff]/20' : 'border-white'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label="Toggle fullscreen"
                  className="cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <h1 className="text-[20px] leading-7 font-bold text-black max-sm:text-[20px] max-sm:leading-[26px] dark:text-white">{v.title}</h1>
        <p className="-mt-2! flex flex-wrap gap-x-2 text-[12px] leading-[18px] text-[#62676e] sm:hidden dark:text-slate-400">
          <span>
            {v.views} · {v.age}
          </span>
          {v.tags.map((t) => (
            <span key={t} className="text-[#3158b9] dark:text-[#8fb0ff]">
              {t}
            </span>
          ))}
        </p>

        {/* Creator & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 max-sm:flex-col-reverse max-sm:items-stretch max-sm:gap-[15px]">
          <div className="flex items-center gap-3.5 max-sm:justify-between max-sm:border-t max-sm:border-[#eceef0] max-sm:pt-3.5 max-sm:dark:border-white/10">
            <button
              type="button"
              onClick={() => onOpenProfile?.(v.creatorId || v.creator, v.creator)}
              className="flex min-w-0 items-center gap-3.5 text-left cursor-pointer transition hover:opacity-85 sm:gap-[30px] max-sm:gap-2.5"
            >
              <img src={v.avatar || defaultAvatar} alt={v.creator} className="h-8 w-8 shrink-0 self-start rounded-full object-cover bg-[#f2eefd] max-sm:h-[45px] max-sm:w-[45px]" />
              <div className="xl:relative xl:-top-[5px]">
                <p className="flex items-center gap-1.5 text-[14.5px] font-bold text-black sm:text-[18px] sm:leading-6 dark:text-white">
                  <span>{v.creator}</span>
                  {v.verified && <VerifiedBadge size={15} />}
                </p>
                <p className="text-[12px] leading-4 font-medium text-[#595959] sm:mt-0.5 dark:text-slate-400">{v.subscribers}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setFollowing(creatorId, !isSubscribed)}
              disabled={!creatorId || isFollowPending(creatorId)}
              className={`h-[38px] shrink-0 rounded-full text-[13px] font-semibold max-sm:px-[17px] sm:h-[55px] sm:w-[208px] sm:text-[16px] sm:font-medium lg:ml-10 max-xl:sm:w-auto max-xl:sm:px-7 transition cursor-pointer ${
                isSubscribed
                  ? 'bg-[#efefef] text-black dark:bg-[#111827] dark:text-white'
                  : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
              }`}
            >
              {isSubscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-[359px]:gap-1.5 xl:gap-3">
            <button
              type="button"
              onClick={() => {
                const nextLiked = !likedVideo;
                setLikedVideo(nextLiked);
                void runOrUndo(
                  syncFeedLike({ postId: v.id, unlike: !nextLiked }),
                  () => setLikedVideo(!nextLiked),
                  'Could not update your like'
                );
              }}
              className={`${ACTION} transition xl:min-w-[111px] xl:gap-[7px]! xl:bg-transparent! xl:px-0! ${
                likedVideo
                  ? 'bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]'
                  : 'bg-[#efefef] max-sm:bg-[#f0f1f3] text-black hover:bg-black/10 dark:bg-[#111827] dark:text-white'
              }`}
            >
              <span className="inline-flex items-center justify-center max-sm:hidden xl:h-11 xl:w-11 xl:rounded-full xl:bg-white xl:shadow-[0_2px_4px_rgba(0,0,0,0.09)] xl:dark:bg-[#111827]">
                <FigmaIcon src={FIGMA_ICONS.visionLike} mode="mask" className="h-[18px] w-5" />
              </span>
              <Heart className={`h-[19px] w-[19px] sm:hidden ${likedVideo ? 'fill-[#5f03ff]' : ''}`} />{' '}
              {controls.hideLikeCount ? 'Like' : formatCompactNumber(displayedLikes)}
            </button>
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/videos?watch=${encodeURIComponent(v.id)}`;
                void navigator.clipboard?.writeText(url);
                setShareCopied(true);
                toast.success('Video link copied');
                window.setTimeout(() => setShareCopied(false), 2000);
              }}
              className={`${ACTION} xl:min-w-[107px] xl:px-3.5 bg-[#efefef] text-black hover:bg-black/10 dark:bg-[#111827] dark:text-white`}
            >
              <FigmaIcon src={FIGMA_ICONS.visionShare} mode="mask" className="h-4 w-4 sm:h-5 sm:w-5" />{' '}
              {shareCopied ? 'Copied' : 'Share'}
            </button>
            <button
              type="button"
              onClick={() => videos.toggleSaveVideo(v.id)}
              className={`${ACTION} xl:min-w-[103px] xl:px-[15px] ${
                isSaved
                  ? 'bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]'
                  : 'bg-[#efefef] max-sm:bg-[#f0f1f3] text-black hover:bg-black/10 dark:bg-[#111827] dark:text-white'
              }`}
            >
              <FigmaIcon src={FIGMA_ICONS.visionSave} mode="mask" className="h-4 w-4 sm:h-[19px] sm:w-[19px]" />{' '}
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((o) => !o)}
                aria-label="More options"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[#efefef] sm:ml-3 xl:ml-[21px] sm:h-12 sm:w-12 max-sm:bg-[#f0f1f3] text-black hover:bg-black/10 dark:bg-[#111827] dark:text-white cursor-pointer"
              >
                <MoreVertical className="h-4 w-4 sm:h-6 sm:w-6" />
              </button>
              {moreMenuOpen && (
                <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-[44px] z-20 w-44 rounded-[14px] border border-black/10 bg-white p-1.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#111827]">
                  <button
                    type="button"
                    onClick={() => {
                      videos.toggleSaveVideo(v.id);
                      setMoreMenuOpen(false);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    {isSaved ? 'Remove from Watch Later' : 'Save to Watch Later'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      void runAction(
                        reportVisionVideo({
                          targetType: 'video',
                          targetId: v.id,
                          reason: 'User reported video',
                        }),
                        'Video reported',
                        'Could not report this video'
                      );
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    Report video
                  </button>
                  {isOwnVideo && (
                    <EngagementControlItems
                      controls={controls}
                      onToggle={(key) => {
                        setMoreMenuOpen(false);
                        void toggleControl(key);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    />
                  )}
                  {isOwnVideo && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setConfirmDelete(true);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      Delete video
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Description Card */}
        <div className="min-h-[100px] rounded-[15px] bg-[#f7f7fa] px-4 pt-[11px] pb-[9px] text-[14px] leading-6 max-sm:min-h-0 max-sm:rounded-[12px] max-sm:bg-[#f1f2f4] max-sm:p-[13px] max-sm:text-[12px] max-sm:leading-[17.4px] dark:bg-[#111827]">
          <p className="font-bold text-black max-sm:font-medium dark:text-white">
            {v.views} · {v.age}
          </p>
          <p
            className={`mt-1 whitespace-pre-line wrap-anywhere text-black max-sm:mt-[3px] max-sm:text-[#101318] dark:text-slate-300 max-sm:dark:text-slate-300 ${
              showFullDesc ? '' : 'line-clamp-2'
            }`}
          >
            {v.description}
          </p>
          <div className="mt-1 max-sm:mt-0 flex items-center justify-between">
            <div className="flex flex-wrap gap-2 text-[#5f03ff] max-sm:hidden dark:text-[#b794ff]">
              {v.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowFullDesc((s) => !s)}
              className="font-bold text-black xl:-mr-[3px] xl:w-[100px] xl:text-left hover:text-[#5f03ff] max-sm:font-normal dark:text-white cursor-pointer"
            >
              <span className="max-sm:hidden">{showFullDesc ? 'Show less' : 'Show more'}</span>
              <span className="sm:hidden">{showFullDesc ? 'less' : 'more'}</span>
            </button>
          </div>
        </div>

        {/* Comments Preview */}
        <button
          type="button"
          aria-expanded={commentsOpen}
          onClick={() => setCommentsOpen((o) => !o)}
          className="-mt-1! block w-full rounded-[12px] bg-[#f1f2f4] p-[13px] text-left text-[12px] leading-[18px] sm:hidden dark:bg-[#111827] cursor-pointer"
        >
          <span className="block text-[#656b72] dark:text-slate-400">
            {controls.commentsDisabled ? 'Comments are off' : `Comments ${watchComments.length}`}
          </span>
          <span className="mt-[5px] flex items-center justify-between gap-3 text-[#101318] dark:text-white">
            <span className="truncate">
              {watchComments[0] && !controls.commentsDisabled ? `“${watchComments[0].text}”` : 'Add a comment...'}
            </span>
            <ChevronLeft className={`h-3.5 w-3.5 shrink-0 ${commentsOpen ? 'rotate-90' : 'rotate-180'}`} />
          </span>
        </button>
        <div className={`space-y-4 pt-2 ${commentsOpen ? '' : 'max-sm:hidden'}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-[20px] leading-7 font-bold text-black dark:text-white">
              {controls.commentsDisabled ? 'Comments' : `${watchComments.length} Comments`}
            </h3>
            <button
              type="button"
              onClick={() => setSortNewest((s) => !s)}
              className="inline-flex items-center gap-1.5 xl:w-[124px] text-[16px] leading-6 font-medium text-[#595959] hover:text-[#5f03ff] dark:text-slate-400 cursor-pointer"
            >
              {sortNewest ? 'Newest first' : 'Sort by'}
            </button>
          </div>

          {controls.commentsDisabled ? (
            <p className="text-[13px] text-[#737373] dark:text-slate-400">Comments are turned off for this video</p>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const text = commentText.trim();
                if (!text || isSending) return;
                const ok = await runAction(
                  syncComment({ postId: v.id, text }),
                  '',
                  'Could not post your comment'
                );
                if (ok) setCommentText('');
              }}
              className="flex items-center gap-3 sm:gap-6"
            >
              <img
                src={authUser?.avatar || defaultAvatar}
                alt={authUser?.name || authUser?.username || 'You'}
                className="h-8 w-8 shrink-0 rounded-full object-cover bg-[#f2eefd]"
              />
              <div className="flex h-[47px] flex-1 items-center gap-3 rounded-[15px] border border-[#d9d9d9] bg-white px-4 focus-within:border-[#5f03ff] dark:border-white/15 dark:bg-[#111827]">
                <Mail className="h-6 w-6 shrink-0 text-[#200e32] dark:text-slate-400" />
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="w-full bg-transparent text-[14px] text-black outline-none placeholder:text-[#595959] dark:text-white"
                />
              </div>
            </form>
          )}

          {(controls.commentsDisabled ? [] : sortNewest ? [...watchComments].reverse() : watchComments).map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-3 pt-1">
              <div className="flex min-w-0 items-start gap-3">
                <img
                  src={c.avatar || defaultAvatar}
                  alt={c.author}
                  className="h-9 w-9 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                />
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-black dark:text-white">
                    {c.author} <span className="ml-1 text-[12px] font-normal text-[#595959] dark:text-slate-400">{c.time}</span>
                  </p>
                  <p className="mt-0.5 wrap-anywhere text-[14px] text-black dark:text-slate-300">{c.text}</p>
                </div>
              </div>
              <div className="flex flex-col items-center text-[#475467] dark:text-slate-400">
                <FigmaIcon src={FIGMA_ICONS.reply} mode="mask" className="h-4 w-4" />
                <span className="text-[12px] leading-4 font-medium text-black dark:text-slate-300">{c.likes}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this video?"
        description="Are you sure? This can't be undone."
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={async () => {
          const ok = await runAction(
            deleteVisionVideo({ postId: v.id }),
            'Video deleted',
            'Could not delete this video'
          );
          setConfirmDelete(false);
          if (ok) videos.setWatchingVideo(null);
        }}
        onCancel={() => setConfirmDelete(false)}
      />

      {/* Up Next Sidebar */}
      <aside>
        <div className="flex items-center justify-between">
          <h3 className="text-[20px] leading-7 font-bold text-black max-sm:text-[19px] dark:text-white">
            <span className="max-sm:hidden">Up next</span>
            <span className="sm:hidden">More like this</span>
          </h3>
          <div className="flex items-center gap-4 pr-3.5 xl:gap-3.5 xl:pr-3 text-[14px] leading-6 text-[#595959] max-sm:gap-2.5 max-sm:pr-0 dark:text-slate-400">
            <span className="xl:w-[85px]">Autoplay</span>
            <button
              type="button"
              role="switch"
              aria-checked={videos.autoplay}
              onClick={videos.toggleAutoplay}
              className={`h-6 w-11 rounded-full p-0.5 transition cursor-pointer ${
                videos.autoplay ? 'bg-[#5f03ff]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition ${
                  videos.autoplay ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>
        </div>

        <div className="mt-[19px] flex flex-wrap gap-3 max-sm:hidden">
          <button
            type="button"
            onClick={() => setUpNextFilter('all')}
            className={`h-9 rounded-full px-4 text-[14px] leading-6 cursor-pointer ${
              upNextFilter === 'all'
                ? 'bg-[#f2eefd] text-black dark:bg-[#374151] dark:text-white'
                : 'bg-[#efefef] text-black dark:bg-[#111827] dark:text-slate-300'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setUpNextFilter('creator')}
            className={`h-9 rounded-full px-4 text-[14px] leading-6 cursor-pointer ${
              upNextFilter === 'creator'
                ? 'bg-[#f2eefd] text-black dark:bg-[#374151] dark:text-white'
                : 'bg-[#efefef] text-black dark:bg-[#111827] dark:text-slate-300'
            }`}
          >
            From {v.creator}
          </button>
          {v.category && v.category !== 'All' && (
            <button
              type="button"
              onClick={() => setUpNextFilter('category')}
              className={`h-9 rounded-full px-4 text-[14px] leading-6 cursor-pointer ${
                upNextFilter === 'category'
                  ? 'bg-[#f2eefd] text-black dark:bg-[#374151] dark:text-white'
                  : 'bg-[#efefef] text-black dark:bg-[#111827] dark:text-slate-300'
              }`}
            >
              {v.category}
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4 max-sm:mt-4 max-sm:space-y-3">
          {upNext.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => videos.setWatchingVideo(item)}
              className="flex w-full gap-3.5 text-left transition hover:opacity-85 max-sm:items-center max-sm:rounded-[12px] max-sm:border max-sm:border-[#d9d9d9] max-sm:p-[11px] max-sm:dark:border-white/15 cursor-pointer"
            >
              <div className="relative h-[68px] w-[120px] max-sm:rounded-[8px] max-[359px]:w-[100px] sm:h-auto sm:w-[44.8%] sm:aspect-video sm:self-start shrink-0 overflow-hidden rounded-[15px] bg-gradient-to-br from-[#5f03ff]/15 to-[#16132b]">
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-2 text-center">
                    <span className="line-clamp-2 text-[11px] font-medium text-white/75">
                      {item.title}
                    </span>
                  </div>
                )}
                {(item.failed || item.duration) && (
                  <span className="absolute right-2 bottom-1.5 inline-flex h-[21px] min-w-[50px] items-center rounded bg-black px-[5px] text-[12px] font-medium text-white">
                    {item.failed ? 'Unavailable' : item.duration}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1 sm:min-h-[127px]">
                <p className="line-clamp-2 text-[16px] leading-6 font-medium text-black sm:min-h-12 max-sm:font-bold max-sm:text-[14px] max-sm:leading-[20px] dark:text-white">
                  {item.title}
                </p>
                <div className="flex items-center gap-2 max-sm:mt-1.5">
                  <img
                    src={item.avatar || defaultAvatar}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full object-cover sm:hidden"
                  />
                  <div className="min-w-0">
                    <p className="mt-[29px] truncate text-[12px] leading-4 font-medium text-[#595959] max-sm:mt-0 max-sm:font-bold max-sm:text-black dark:text-slate-400 max-sm:dark:text-white">
                      {item.creator}
                    </p>
                    <p className="text-[12px] leading-4 font-medium text-[#595959] sm:mt-1 dark:text-slate-400 max-sm:text-[11px] max-sm:text-[#595959] max-sm:dark:text-slate-400">
                      {item.views} · {item.age}
                    </p>
                  </div>
                </div>
              </div>
              <Play className="h-6 w-6 shrink-0 text-black sm:hidden dark:text-white" />
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
