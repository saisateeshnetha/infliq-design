/**
 * @module pages/videos/components/ShortsView.tsx
 * Shorts and Vision video hub view component (ShortsView).
 */
import { useFollow } from '@/hooks/useFollow';
import { runOrUndo, runAction, loadErrorText } from '@/utils/apiShapes';
import { commentLike, mapApiComments } from '@/utils/comments';
import { useRepost } from '@/hooks/useRepost';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Overlay } from '@/components/common/Overlay';
import { useReelScroll } from '@/hooks/useReelScroll';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSwipeable } from 'react-swipeable';
import toast from 'react-hot-toast';
import { Angry, ArrowUp, ArrowDown, Heart, Laugh, LoaderCircle, Smile, ThumbsUp, X, Volume2, VolumeX, Plus } from 'lucide-react';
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
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { removeShortById } from '@/store/slices/videosSlice';
import type { useVideosController } from '@/hooks/controllers/useVideosController';
import type { FeedComment, ShortItem } from '@/types';
import { EmptyState } from '@/components/common';
import { useEngagementControls } from '@/hooks/useEngagementControls';
import { EngagementBar } from '@/components/engagement/EngagementBar';
import { EngagementControlItems } from '@/components/engagement/EngagementControlItems';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { ShortSlide } from './ShortSlide';

/** Size of the video area: the whole screen on a phone, a rounded card on larger screens. */
const STAGE_CLASS =
  'overflow-hidden bg-black max-sm:fixed max-sm:inset-0 max-sm:z-30 sm:relative sm:h-[calc(100dvh-172px)] sm:min-h-[480px] sm:max-h-[945px] sm:min-w-[240px] sm:max-w-[520px] sm:aspect-[509/945] sm:rounded-[36px]';

/** Quick reactions a phone user can add to a comment. */
const COMMENT_REACTIONS = [
  ['thumbs up', '👍', ThumbsUp],
  ['heart', '❤️', Heart],
  ['smile', '🙂', Smile],
  ['laugh', '😄', Laugh],
  ['angry', '😠', Angry],
] as const;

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
  const areaRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const draggedAtRef = useRef(0);

  const s = videos.currentShort;
  const [seenShortId, setSeenShortId] = useState(s?.id);
  if (seenShortId !== s?.id) {
    // Another short came on screen: it starts playing, with its options closed.
    setSeenShortId(s?.id);
    setPausedShortId(null);
    setShortMenuOpen(false);
  }
  const { controls, controlsOf, toggle: toggleControl } = useEngagementControls(s);
  const { data: commentsData, error: commentsError } = useGetPostCommentsQuery(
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

  useReelScroll({
    scrollerRef,
    wheelRef: areaRef,
    ids: videos.shorts.map((short) => short.id),
    index: videos.currentShortIndex,
    onIndexChange: videos.setShortIndex,
    wheelEnabled: !commentsOpen,
  });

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

  // Fingers scroll the strip itself; this is for dragging with a mouse.
  const mouseDragHandlers = useSwipeable({
    onSwipedUp: videos.nextShort,
    onSwipedDown: videos.prevShort,
    onSwiped: () => {
      draggedAtRef.current = Date.now();
    },
    trackMouse: true,
    trackTouch: false,
  });

  const sheetDragHandlers = useSwipeable({ onSwipedDown: () => setCommentsOpen(false) });

  if (!s && videos.isShortsLoading) {
    return (
      <div className={`mx-auto flex items-center justify-center ${STAGE_CLASS}`}>
        <LoaderCircle className="h-8 w-8 animate-spin text-white/80" aria-label="Loading shorts" />
      </div>
    );
  }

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

  const isOwn = (short: ShortItem) => short.creator === authUser?.name || short.creator === authUser?.username;
  const isOwnShort = isOwn(s);
  const creatorId = s.creatorId ?? '';
  const following = isFollowing(creatorId);

  const handleTogglePlay = () => {
    // The mouse button was released after a drag, not a click.
    if (Date.now() - draggedAtRef.current < 250) return;
    setPausedShortId((id) => (id === s.id ? null : s.id));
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
      ref={areaRef}
      className="relative mx-auto flex max-w-[776px] items-center justify-center sm:rounded-[25px] sm:p-4 sm:shadow-[0_0_4px_rgba(0,0,0,0.15)] xl:max-w-none dark:sm:bg-[#111827] dark:sm:shadow-none"
    >
      {/* Tall Vertical Reel Card matching shorts.png */}
      <div {...mouseDragHandlers} className={STAGE_CLASS}>
        <div
          ref={scrollerRef}
          className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain select-none"
        >
          {videos.shorts.map((short, i) => {
            const active = i === videos.currentShortIndex;
            const ownerId = short.creatorId ?? '';
            return (
              <section
                key={short.id}
                aria-label={`Short by ${short.creator}`}
                aria-hidden={!active}
                inert={!active}
                className="relative h-full w-full snap-start snap-always overflow-hidden bg-black"
              >
                {/* Only the video on screen and its neighbours are loaded. */}
                {Math.abs(i - videos.currentShortIndex) <= 1 && (
                  <ShortSlide
                    short={short}
                    controls={controlsOf(short)}
                    shares={short.shares + (sharedShorts[short.id] ?? 0)}
                    active={active}
                    paused={pausedShortId === short.id}
                    muted={isMuted}
                    loop={!autoScroll}
                    isOwn={isOwn(short)}
                    following={isFollowing(ownerId)}
                    followDisabled={!ownerId || isFollowPending(ownerId)}
                    onTogglePlay={handleTogglePlay}
                    onEnded={() => {
                      if (active && autoScroll) videos.nextShort();
                    }}
                    onSoundBlocked={() => setIsMuted(true)}
                    onOpenProfile={() => onOpenProfile?.(short.creatorId || short.creator, short.creator)}
                    onFollow={() => setFollowing(ownerId, !isFollowing(ownerId))}
                    onLike={() => videos.toggleLikeShort(short.id)}
                    onComment={handleOpenComments}
                    onShare={handleShareShort}
                    onMore={() => setShortMenuOpen((open) => !open)}
                  />
                )}
              </section>
            );
          })}
        </div>

        {shortMenuOpen && (
          <button
            type="button"
            aria-label="Close options"
            onClick={() => setShortMenuOpen(false)}
            className="absolute inset-0 z-10 cursor-default"
          />
        )}
        {/* Options, opened from the three dots */}
        <div className="absolute z-20 max-sm:right-[72px] max-sm:bottom-[calc(80px+env(safe-area-inset-bottom))] sm:right-4 sm:bottom-24">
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

        {s.streamUrl && (
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? 'Unmute short' : 'Mute short'}
            className="absolute right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm cursor-pointer max-sm:top-[calc(22px+env(safe-area-inset-top))] sm:top-4 sm:bg-black/50"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Desktop Right Column matching shorts.png */}
      <div className="hidden sm:flex h-[calc(100dvh-172px)] min-h-[480px] max-h-[945px] min-w-[165px] flex-1 flex-col items-center justify-between gap-4 pr-[55px] min-[1700px]:pr-0 [@media(min-height:1000px)]:gap-0">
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
              <span className="truncate text-[13px] lg:text-[16px] font-black text-black dark:text-[#f8fafc]">{s.creator}</span>
              {s.verified && <VerifiedBadge size={16} className="-mr-1 ml-0.5" />}
            </div>
          </button>
          {!isOwnShort && (
            <button
              type="button"
              onClick={() => setFollowing(creatorId, !following)}
                disabled={!creatorId || isFollowPending(creatorId)}
              className={`inline-flex h-[27px] items-center gap-[3px] rounded-full px-[9px] text-[12px] font-semibold transition disabled:opacity-60 cursor-pointer ${
                following
                  ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-[#111827] dark:text-white'
                  : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
              }`}
            >
              {!following && <Plus className="h-3.5 w-3.5" strokeWidth={3} />}
              {following ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        <div className="[@media(min-height:1000px)]:mt-[115px] [@media(min-height:1000px)]:mb-auto [@media(min-height:1000px)]:[&>div]:gap-[45px]">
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
            onMore={() => setShortMenuOpen((open) => !open)}
          />
        </div>

        {/* Audio vinyl disc matching bottom-right circle on shorts.png */}
        <div
          className="relative h-[51px] w-[51px] shrink-0 overflow-hidden [@media(max-height:760px)]:hidden rounded-full border-2 border-white bg-black shadow-md"
          style={{ animation: 'infliq-spin-slow 10s linear infinite' }}
        >
          <img src={s.discImage || defaultAvatar} alt="Original audio" className="h-full w-full object-cover bg-white" />
          <span className="absolute inset-0 m-auto h-2.5 w-2.5 rounded-full bg-white ring-2 ring-black/40" />
        </div>
      </div>

      {/* Reel Up / Down Switcher Dock */}
      <div className="absolute top-[45%] right-0 hidden flex-col xl:[@media(min-height:1000px)]:-mt-[23px] gap-[29px] sm:flex">
        <button
          type="button"
          onClick={videos.prevShort}
          aria-label="Previous short"
          className="inline-flex h-14 w-[55px] items-center justify-center rounded-l-[14px] bg-white text-black shadow-[0_0_5px_rgba(0,0,0,0.2)] transition hover:text-[#5f03ff] dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
        >
          <ArrowUp className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={videos.nextShort}
          aria-label="Next short"
          className="inline-flex h-14 w-[55px] items-center justify-center rounded-l-[14px] bg-white text-black shadow-[0_0_5px_rgba(0,0,0,0.2)] transition hover:text-[#5f03ff] dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
        >
          <ArrowDown className="h-6 w-6" />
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
        <Overlay
          label="Comments"
          onClose={() => setCommentsOpen(false)}
          className="!items-stretch !justify-end !p-0 bg-black/25 max-sm:!items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full flex-col overflow-hidden bg-white max-sm:h-[75dvh] max-sm:animate-[infliq-slide-up_0.24s_ease-out] max-sm:rounded-t-[40px] sm:h-full sm:w-[446px] sm:animate-[infliq-slide-left_0.22s_ease-out] shadow-[-10px_0_32px_rgba(0,0,0,0.18)] dark:border-l dark:border-white/10 dark:bg-[#111827]"
          >
          <button
            type="button"
            {...sheetDragHandlers}
            onClick={() => setCommentsOpen(false)}
            aria-label="Close comments"
            className="flex h-9 w-full shrink-0 touch-none items-center justify-center cursor-pointer sm:hidden"
          >
            <span className="h-1 w-[66px] rounded-full bg-[#5e5e5e] dark:bg-slate-500" />
          </button>
          <div className="hidden items-center justify-between px-4 pt-6 pb-4 sm:flex dark:border-white/10">
            <h3 className="text-[18px] font-bold text-black dark:text-white">Comments</h3>
            <button
              type="button"
              onClick={() => setCommentsOpen(false)}
              aria-label="Close comments"
              className="inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-white text-black shadow-md hover:bg-black/5 dark:bg-[#111827] dark:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5 max-sm:pt-2 sm:space-y-9 sm:px-4 sm:pt-6">
            {shortComments.length === 0 && (
              <p className="pt-10 text-center text-[13px] text-[#8e8e93]">{loadErrorText(commentsError) || 'No comments yet. Be the first to comment.'}</p>
            )}
            {shortComments.map((c) => {
              const { liked: cLiked, likes: cLikes } = commentLike(c, likedComments);
              return (
                <div key={c.id} className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <img
                      src={c.avatar || defaultAvatar}
                      alt={c.author}
                      className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd] max-sm:h-[52px] max-sm:w-[52px]"
                    />
                    <div className="min-w-0 max-sm:pt-1.5">
                      <p className="text-[14px] font-bold text-black dark:text-white">
                        {c.author}{' '}
                        <span className="ml-1 font-normal italic text-[#8e8e93]">{c.time}</span>
                      </p>
                      <p className="mt-0.5 wrap-anywhere text-[13px] sm:text-[14px] text-[#222222] dark:text-slate-300">
                        {c.text}
                      </p>
                      <p className="mt-1 text-[14px] text-[#8e8e93] max-sm:hidden">
                        {cLikes} {cLikes === 1 ? 'Like' : 'Likes'} &nbsp;&nbsp;&nbsp; {c.replies}{' '}
                        {c.replies === 1 ? 'Reply' : 'Replies'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-7 pt-2 text-black max-sm:flex-row-reverse max-sm:gap-9 dark:text-slate-300">
                    <button
                      type="button"
                      onClick={() => {
                        setCommentText(`@${c.author} `);
                        commentInputRef.current?.focus();
                      }}
                      aria-label={`Reply to ${c.author}`}
                      className="flex flex-col items-center gap-1 cursor-pointer transition hover:text-[#5f03ff]"
                    >
                      <FigmaIcon src={FIGMA_ICONS.reply} mode="mask" className="h-[18px] w-[18px] max-sm:h-6 max-sm:w-5" />
                      <span className="text-[11px] leading-none font-medium sm:hidden">{c.replies}</span>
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
                      className={`flex flex-col items-center gap-1 cursor-pointer transition hover:text-[#ff049f] ${
                        cLiked ? 'text-[#ff049f]' : ''
                      }`}
                    >
                      <FigmaIcon
                        src={cLiked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove}
                        mode="mask"
                        className="h-[22px] w-[16px] max-sm:h-6 max-sm:w-[18px]"
                      />
                      <span className="text-[11px] leading-none font-medium text-black sm:hidden dark:text-slate-300">{cLikes}</span>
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
            <>
            <div className="flex items-center justify-between border-t border-black/20 px-6 py-3.5 sm:hidden dark:border-white/10">
              {COMMENT_REACTIONS.map(([name, emoji, Icon]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`Add ${name}`}
                  onClick={() => setCommentText(`${commentText}${emoji}`)}
                  className="text-black dark:text-white cursor-pointer"
                >
                  <Icon className={`h-6 w-6 ${name === 'heart' || name === 'thumbs up' ? 'fill-current' : ''}`} />
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => void handleSendComment(e)}
              className="flex items-center gap-3 border-t border-black/10 px-6 py-4 sm:px-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-white/10"
            >
              <img
                src={authUser?.avatar || defaultAvatar}
                alt={authUser?.name || authUser?.username || 'You'}
                className="h-10 w-10 rounded-full object-cover bg-[#f2eefd] sm:h-[50px] sm:w-[50px]"
              />
              <input
                ref={commentInputRef}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Type Comment"
                className="min-w-0 flex-1 bg-transparent text-[16px] text-black sm:text-[14px] outline-none placeholder:text-[#737373] dark:text-white"
              />
              <button
                type="submit"
                aria-label="Send"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] text-[13.5px] font-semibold text-white transition cursor-pointer max-sm:h-[52px] max-sm:w-[52px] max-sm:bg-[#5f03ff] sm:h-[40px] sm:bg-black sm:px-5 sm:hover:bg-neutral-800 dark:bg-[#5f03ff]"
              >
                <FigmaIcon src={FIGMA_ICONS.sendOutline} mode="mask" className="h-4 w-4 text-white max-sm:h-6 max-sm:w-6" />
                <span className="max-sm:hidden">Send</span>
              </button>
            </form>
            </>
          )}
          </div>
        </Overlay>
      )}
    </div>
  );
}
