/**
 * @module pages/videos/components/ShortsView.tsx
 * Shorts and Vision video hub view component (ShortsView).
 */
import { useFollow } from '@/hooks/useFollow';
import { runOrUndo, runAction } from '@/utils/apiShapes';
import { commentLike, mapApiComments } from '@/utils/comments';
import { useRepost } from '@/hooks/useRepost';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PostMusic } from '@/components/common/PostMusic';
import { useEffect, useRef, useState, type FormEvent, type WheelEvent } from 'react';
import { motion } from 'framer-motion';
import { useSwipeable } from 'react-swipeable';
import toast from 'react-hot-toast';
import { ArrowUp, ArrowDown, X, Volume2, VolumeX, Play, MoreVertical } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import {
  useDeleteFeedPostMutation,
  useGetPostCommentsQuery,
  useIncrementPostViewMutation,
  useShareExplorePostMutation,
  useSubmitContentReportMutation,
  useSyncCommentLikeMutation,
  useSyncFeedCommentMutation,
  useSyncToggleSaveVideoMutation,
} from '@/services/api';
import { attachHlsStream } from '@/services/mediaService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { removeShortById } from '@/store/slices/videosSlice';
import type { useVideosController } from '@/hooks/controllers/useVideosController';
import type { FeedComment } from '@/types';
import { EmptyState } from '@/components/common';
import { useEngagementControls } from '@/hooks/useEngagementControls';
import { EngagementBar } from '@/components/engagement/EngagementBar';
import { EngagementControlItems } from '@/components/engagement/EngagementControlItems';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';

interface ShortsViewProps {
  videos: ReturnType<typeof useVideosController>;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function ShortsView({ videos, onOpenProfile }: ShortsViewProps) {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((s) => s.auth.user);
  const { isFollowing, isFollowPending, setFollowing } = useFollow();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shortMenuOpen, setShortMenuOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sharedShorts, setSharedShorts] = useState<Record<string, number>>({});
  const [savedShorts, setSavedShorts] = useState<Record<string, boolean>>({});
  const [autoScroll, setAutoScroll] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [pausedShortId, setPausedShortId] = useState<string | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastWheelAtRef = useRef<number>(0);

  const s = videos.currentShort;
  const isPaused = pausedShortId === s?.id;
  const { controls, toggle: toggleControl } = useEngagementControls(s);
  const { data: commentsData } = useGetPostCommentsQuery(
    { postId: s?.id || '' },
    { skip: !s?.id || !commentsOpen }
  );
  const [incrementShortView] = useIncrementPostViewMutation();
  const [syncComment, { isLoading: isSending }] = useSyncFeedCommentMutation();
  const [syncCommentLike] = useSyncCommentLikeMutation();
  const [shareShortMutation] = useShareExplorePostMutation();
  const { reposted, reposts, toggleRepost } = useRepost(s);
  const [toggleSaveShort] = useSyncToggleSaveVideoMutation();
  const [deleteShort, { isLoading: isDeleting }] = useDeleteFeedPostMutation();
  const [reportShort] = useSubmitContentReportMutation();

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !s?.streamUrl) return;
    if (s.streamUrl.endsWith('.m3u8')) {
      return attachHlsStream(el, s.streamUrl, s.fallbackUrl);
    }
    el.src = s.streamUrl;
    void el.play().catch(() => undefined);
    return undefined;
  }, [s?.fallbackUrl, s?.id, s?.streamUrl]);

  const shortComments: FeedComment[] = mapApiComments(commentsData?.comments, { rawAvatar: true });

  useEffect(() => {
    if (!s?.id) return;
    void incrementShortView({ postId: s.id });
  }, [incrementShortView, s?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && commentsOpen) {
        setCommentsOpen(false);
        return;
      }
      if (commentsOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        videos.nextShort();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        videos.prevShort();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commentsOpen, videos]);

  const handleWheelSwitch = (e: WheelEvent<HTMLDivElement>) => {
    if (commentsOpen || videos.shorts.length <= 1) return;
    if (Math.abs(e.deltaY) < 20) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < 420) return;
    lastWheelAtRef.current = now;
    if (e.deltaY > 0) {
      videos.nextShort();
    } else {
      videos.prevShort();
    }
  };

  const reelSwipeHandlers = useSwipeable({
    onSwipedUp: videos.nextShort,
    onSwipedDown: videos.prevShort,
    trackMouse: true,
  });

  if (!s) {
    return (
      <div className="mx-auto max-w-[776px] py-10">
        <EmptyState
          title="No Shorts yet"
          description="Short vertical videos from creators will appear here."
        />
      </div>
    );
  }

  const isOwnShort = s.creator === authUser?.name || s.creator === authUser?.username;
  const creatorId = s.creatorId ?? '';
  const following = isFollowing(creatorId);

  const handleTogglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => undefined);
      setPausedShortId(null);
    } else {
      el.pause();
      setPausedShortId(s.id);
    }
  };

  const handleOpenComments = () => {
    if (controls.commentsDisabled) {
      toast('Commenting is turned off for this short');
      return;
    }
    setCommentsOpen(true);
  };

  const handleShareShort = () => {
    const url = `${window.location.origin}/videos?short=${encodeURIComponent(s.id)}`;
    void navigator.clipboard?.writeText(url);
    shareShortMutation({ pinId: s.id, channel: 'copy_link' })
      .unwrap()
      .then(() => setSharedShorts((prev) => ({ ...prev, [s.id]: (prev[s.id] ?? 0) + 1 })))
      .catch(() => undefined); // The link is copied either way; only the count stays.
    toast.success('Short link copied');
  };

  const handleSendComment = async (e: FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || isSending) return;
    const ok = await runAction(syncComment({ postId: s.id, text }), '', 'Could not post your comment');
    if (ok) setCommentText('');
  };

  return (
    <div
      onWheel={handleWheelSwitch}
      className="relative mx-auto flex max-w-[776px] items-center justify-center max-sm:-mx-3 sm:rounded-[25px] sm:p-4 sm:shadow-[0_0_4px_rgba(0,0,0,0.15)] xl:max-w-none dark:sm:bg-[#111827] dark:sm:shadow-none"
    >
      {/* Tall Vertical Reel Card matching shorts.png */}
      <motion.div
        key={s.id}
        {...reelSwipeHandlers}
        initial={{ opacity: 0.75, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative h-[calc(100dvh-184px-env(safe-area-inset-bottom))] min-h-[420px] w-full overflow-hidden bg-black sm:h-[calc(100dvh-172px)] sm:min-h-[480px] sm:max-h-[945px] sm:w-auto sm:min-w-[240px] sm:max-w-[520px] sm:aspect-[509/945] sm:rounded-[36px]"
      >
        {/* Top-left Short Options (Copy link / Report / Delete) */}
        <div className="absolute top-4 left-4 z-20">
          <button
            type="button"
            onClick={() => setShortMenuOpen((o) => !o)}
            aria-label="Short options"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm cursor-pointer"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {shortMenuOpen && (
            <div className="animate-[infliq-pop-in_0.16s_ease-out] mt-1.5 w-48 rounded-[12px] border border-white/15 bg-[#161428] p-1.5 text-xs text-white shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setShortMenuOpen(false);
                  onOpenProfile?.(s.creatorId || s.creator, s.creator);
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
              >
                View profile
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !savedShorts[s.id];
                  setSavedShorts((prev) => ({ ...prev, [s.id]: next }));
                  void runOrUndo(
                    toggleSaveShort({ videoId: s.id, unsave: !next }),
                    () => setSavedShorts((prev) => ({ ...prev, [s.id]: !next })),
                    'Could not update saved shorts',
                    next ? 'Short saved' : 'Removed from saved'
                  );
                  setShortMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
              >
                {savedShorts[s.id] ? 'Saved' : 'Save short'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !autoScroll;
                  setAutoScroll(next);
                  toast.success(next ? 'Auto scroll enabled' : 'Auto scroll disabled');
                  setShortMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
              >
                <span>Auto scroll</span>
                <span className={`text-[10px] font-bold ${autoScroll ? 'text-[#b794ff]' : 'text-white/50'}`}>
                  {autoScroll ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShortMenuOpen(false);
                  toast(`Shared publicly by ${s.creator} on INFLIQ`, { icon: 'ℹ️' });
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
              >
                Why you&apos;re seeing this
              </button>
              <button
                type="button"
                onClick={() => {
                  handleShareShort();
                  setShortMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={() => {
                  setShortMenuOpen(false);
                  void runAction(
                    reportShort({
                      targetType: 'short',
                      targetId: s.id,
                      reason: 'User reported short',
                    }),
                    'Short reported',
                    'Could not report this short'
                  );
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
              >
                Report short
              </button>
              {isOwnShort && (
                <EngagementControlItems
                  controls={controls}
                  onToggle={(key) => {
                    setShortMenuOpen(false);
                    void toggleControl(key);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
                />
              )}
              {isOwnShort && (
                <button
                  type="button"
                  onClick={() => {
                    setShortMenuOpen(false);
                    setConfirmDelete(true);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left font-semibold text-[#ff4d6d] hover:bg-white/10 cursor-pointer"
                >
                  Delete short
                </button>
              )}
            </div>
          )}
        </div>

        {s.streamUrl ? (
          <>
            <video
              ref={videoRef}
              poster={s.image || undefined}
              muted={isMuted}
              loop={!autoScroll}
              onEnded={() => {
                if (autoScroll) videos.nextShort();
              }}
              playsInline
              autoPlay
              onClick={handleTogglePlay}
              className="h-full w-full cursor-pointer object-cover"
            />
            {isPaused && (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Play short"
                className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm cursor-pointer"
              >
                <Play className="h-6 w-6 fill-white" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Unmute short' : 'Mute short'}
              className="absolute top-4 left-16 z-10 inline-flex sm:right-4 sm:left-auto h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm cursor-pointer"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </>
        ) : s.image ? (
          <img
            src={s.image}
            alt={s.caption}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5f03ff]/25 via-[#16132b] to-[#0b0f1a] p-8 text-center">
            <p className="text-sm font-medium text-white/80">{s.caption || 'Short'}</p>
          </div>
        )}

        {/* Mobile bottom creator info & overlay controls */}
        <div className="sm:hidden absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
        <div className="sm:hidden absolute right-3 bottom-16 text-white">
          <EngagementBar
            layout="vertical"
            onMedia
            likes={s.likes}
            liked={s.liked}
            commentsCount={s.comments}
            reposts={reposts}
            reposted={reposted}
            shares={s.shares + (sharedShorts[s.id] ?? 0)}
            onLike={() => videos.toggleLikeShort(s.id)}
            hideLikes={controls.hideLikeCount}
            hideShares={controls.hideShareCount}
            hideComments={controls.commentsDisabled}
            onComment={handleOpenComments}
            onRepost={toggleRepost}
            onShare={handleShareShort}
          />
        </div>
        <div className="sm:hidden absolute inset-x-0 bottom-0 p-4 text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenProfile?.(s.creatorId || s.creator, s.creator)}
              className="flex items-center gap-2 text-left cursor-pointer hover:opacity-85"
            >
              <img src={s.avatar || defaultAvatar} alt={s.creator} className="h-9 w-9 rounded-full border border-white object-cover bg-white" />
              <span className="text-sm font-semibold">{s.creator}</span>
              {s.verified && <VerifiedBadge size={16} />}
            </button>
            {!isOwnShort && (
              <button
                type="button"
                onClick={() => setFollowing(creatorId, !following)}
                disabled={!creatorId || isFollowPending(creatorId)}
                className="ml-1 rounded-full bg-[#5f03ff] px-3 py-1 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
              >
                {following ? 'Following' : '+ Follow'}
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-white/90">
            {s.caption} <span className="font-semibold">{s.hashtag}</span>
          </p>
          {s.audio && (
            <div className="mt-2 pr-14">
              <PostMusic key={s.id} audio={s.audio} onMedia />
            </div>
          )}
        </div>
        {s.audio && (
          <div className="absolute inset-x-4 bottom-4 hidden sm:block">
            <PostMusic key={s.id} audio={s.audio} onMedia />
          </div>
        )}
      </motion.div>

      {/* Desktop Right Column matching shorts.png */}
      <div className="hidden sm:flex h-[calc(100dvh-172px)] min-h-[480px] max-h-[945px] min-w-[165px] flex-1 flex-col items-center justify-between gap-4 pr-[55px] min-[1700px]:pr-0">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenProfile?.(s.creatorId || s.creator, s.creator)}
            className="flex flex-col items-center gap-2 cursor-pointer transition hover:opacity-85"
            aria-label={`View ${s.creator} profile`}
          >
            <img
              src={s.avatar || defaultAvatar}
              alt={s.creator}
              className="h-[55px] w-[55px] rounded-full object-cover bg-white"
            />
            <div className="flex max-w-[160px] items-center gap-1 min-[1700px]:max-w-[190px]">
              <span className="truncate text-[13px] lg:text-[16px] font-bold text-black dark:text-[#f8fafc]">{s.creator}</span>
              {s.verified && <VerifiedBadge size={15} />}
            </div>
          </button>
          {!isOwnShort && (
            <button
              type="button"
              onClick={() => setFollowing(creatorId, !following)}
                disabled={!creatorId || isFollowPending(creatorId)}
              className={`rounded-full px-4 py-1 text-[12px] font-semibold transition disabled:opacity-60 cursor-pointer ${
                following
                  ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-[#111827] dark:text-white'
                  : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
              }`}
            >
              {following ? 'Following' : '+ Follow'}
            </button>
          )}
        </div>

        <EngagementBar
          layout="vertical"
          likes={s.likes}
          liked={s.liked}
          commentsCount={s.comments}
          reposts={reposts}
          reposted={reposted}
          shares={s.shares + (sharedShorts[s.id] ?? 0)}
          onLike={() => videos.toggleLikeShort(s.id)}
          hideLikes={controls.hideLikeCount}
          hideShares={controls.hideShareCount}
          hideComments={controls.commentsDisabled}
          onComment={handleOpenComments}
          onRepost={toggleRepost}
          onShare={handleShareShort}
        />

        {/* Audio vinyl disc matching bottom-right circle on shorts.png */}
        <div
          className="relative h-[51px] w-[51px] overflow-hidden rounded-full border-2 border-white bg-black shadow-md"
          style={{ animation: 'infliq-spin-slow 10s linear infinite' }}
        >
          <img src={s.discImage || defaultAvatar} alt="Original audio" className="h-full w-full object-cover bg-white" />
          <span className="absolute inset-0 m-auto h-2.5 w-2.5 rounded-full bg-white ring-2 ring-black/40" />
        </div>
      </div>

      {/* Reel Up / Down Switcher Dock */}
      <div className="absolute top-[45%] right-0 hidden flex-col gap-[29px] sm:flex">
        <button
          type="button"
          onClick={videos.prevShort}
          aria-label="Previous short"
          className="inline-flex h-14 w-[55px] items-center justify-center rounded-l-[14px] bg-white text-black shadow-[0_0_5px_rgba(0,0,0,0.2)] transition hover:text-[#5f03ff] dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={videos.nextShort}
          aria-label="Next short"
          className="inline-flex h-14 w-[55px] items-center justify-center rounded-l-[14px] bg-white text-black shadow-[0_0_5px_rgba(0,0,0,0.2)] transition hover:text-[#5f03ff] dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this short?"
        description="Are you sure? This can't be undone."
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={async () => {
          const ok = await runAction(deleteShort({ postId: s.id }), 'Short deleted', 'Could not delete this short');
          setConfirmDelete(false);
          if (ok) dispatch(removeShortById(s.id));
        }}
        onCancel={() => setConfirmDelete(false)}
      />

      {/* Slide-over Comments_1 Drawer matching comments_1.png */}
      {commentsOpen && (
        <div
          onClick={() => setCommentsOpen(false)}
          className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-slide-left_0.22s_ease-out] flex h-full w-full sm:w-[453px] flex-col bg-white shadow-[-10px_0_32px_rgba(0,0,0,0.18)] dark:border-l dark:border-white/10 dark:bg-[#161428]"
          >
          <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 dark:border-white/10">
            <h3 className="text-[18px] font-bold text-black dark:text-white">Comments</h3>
            <button
              type="button"
              onClick={() => setCommentsOpen(false)}
              aria-label="Close comments"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-sm border border-black/5 hover:bg-black/5 dark:bg-[#111827] dark:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {shortComments.length === 0 && (
              <p className="pt-10 text-center text-[13px] text-[#8e8e93]">No comments yet. Be the first to comment.</p>
            )}
            {shortComments.map((c) => {
              const { liked: cLiked, likes: cLikes } = commentLike(c, likedComments);
              return (
                <div key={c.id} className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <img
                      src={c.avatar || defaultAvatar}
                      alt={c.author}
                      className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                    />
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-black dark:text-white">
                        {c.author}{' '}
                        <span className="ml-1 font-normal italic text-[#8e8e93]">{c.time}</span>
                      </p>
                      <p className="mt-0.5 wrap-anywhere text-[13px] text-[#222222] dark:text-slate-300">
                        {c.text}
                      </p>
                      <p className="mt-1.5 text-[12px] text-[#8e8e93]">
                        {cLikes} {cLikes === 1 ? 'Like' : 'Likes'} &nbsp;&nbsp;&nbsp; {c.replies}{' '}
                        {c.replies === 1 ? 'Reply' : 'Replies'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 pt-1 text-black dark:text-slate-300">
                    <button
                      type="button"
                      onClick={() => {
                        setCommentText(`@${c.author} `);
                        commentInputRef.current?.focus();
                      }}
                      aria-label={`Reply to ${c.author}`}
                      className="cursor-pointer transition hover:text-[#5f03ff]"
                    >
                      <FigmaIcon src={FIGMA_ICONS.reply} mode="mask" className="h-[18px] w-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextLiked = !cLiked;
                        setLikedComments((prev) => ({ ...prev, [c.id]: nextLiked }));
                        void runOrUndo(
                          syncCommentLike({ commentId: c.id, unlike: !nextLiked }),
                          () => setLikedComments((prev) => ({ ...prev, [c.id]: !nextLiked })),
                          'Could not update your like'
                        );
                      }}
                      aria-label="Like comment"
                      className={`cursor-pointer transition hover:text-[#ff049f] ${
                        cLiked ? 'text-[#ff049f]' : ''
                      }`}
                    >
                      <FigmaIcon
                        src={cLiked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove}
                        mode="mask"
                        className="h-[22px] w-[16px]"
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {controls.commentsDisabled ? (
            <p className="border-t border-black/10 px-6 py-5 text-center text-[13px] text-[#737373] dark:border-white/10 dark:text-slate-400">
              Comments are turned off for this short
            </p>
          ) : (
            <form
              onSubmit={(e) => void handleSendComment(e)}
              className="flex items-center gap-3 border-t border-black/10 px-6 py-4 dark:border-white/10"
            >
              <img
                src={authUser?.avatar || defaultAvatar}
                alt={authUser?.name || authUser?.username || 'You'}
                className="h-10 w-10 rounded-full object-cover bg-[#f2eefd]"
              />
              <input
                ref={commentInputRef}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Type Comment"
                className="flex-1 bg-transparent text-[14px] text-black outline-none placeholder:text-[#737373] dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-black px-5 text-[13.5px] font-semibold text-white transition hover:bg-neutral-800 dark:bg-[#5f03ff] cursor-pointer"
              >
                <FigmaIcon src={FIGMA_ICONS.sendOutline} mode="mask" className="h-4 w-4 text-white" />
                <span>Send</span>
              </button>
            </form>
          )}
          </div>
        </div>
      )}
    </div>
  );
}
