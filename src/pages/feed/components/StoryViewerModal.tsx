/**
 * @module pages/feed/components/StoryViewerModal.tsx
 * Feed, stories, and buzz view component (StoryViewerModal).
 */
import { runAction, errorMessage, runOrUndo } from '@/utils/apiShapes';
import { useCallback, useEffect, useState } from 'react';
import Stories from 'react-insta-stories';
import { motion } from 'framer-motion';
import { useSwipeable } from 'react-swipeable';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { X, ArrowLeft, ArrowRight, Plus, Trash2, Eye, MessageCircle, Heart, Pause, Play, Send, Volume2, VolumeX, MoreHorizontal, Link2, User } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { FIGMA_ICONS } from '@/constants/media';
import {
  useAddStoryCommentMutation,
  useDeleteFeedPostMutation,
  useGetPostViewersQuery,
  useIncrementPostViewMutation,
  useSyncFeedLikeMutation,
} from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { removeStoryById } from '@/store/slices/feedSlice';
import type { StoryItem } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { UnreadDot } from '@/components/notifications/UnreadDot';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { PostMusic } from '@/components/common/PostMusic';
import { StoryCommentsPanel } from './StoryCommentsPanel';

interface StoryViewerModalProps {
  stories: StoryItem[];
  activeIndex: number | null;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
  onOpenCreateStory: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  onMessageUser?: (userId: string, profile?: { name: string; avatar?: string }) => void;
}

export function StoryViewerModal({
  stories,
  activeIndex,
  onSelectIndex,
  onClose,
  onOpenCreateStory,
  onOpenProfile,
  onMessageUser,
}: StoryViewerModalProps) {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((s) => s.auth.user);
  const [deleteStory] = useDeleteFeedPostMutation();
  const [incrementPostView] = useIncrementPostViewMutation();
  const [syncStoryLike] = useSyncFeedLikeMutation();
  const [addStoryComment] = useAddStoryCommentMutation();
  const [openedAt] = useState(() => Date.now());
  const [autoPlayStories, setAutoPlayStories] = useState(true);
  const [storyPaused, setStoryPaused] = useState(false);
  const [storyMuted, setStoryMuted] = useState(true);
  const [storyMenuOpen, setStoryMenuOpen] = useState(false);
  const [likedStories, setLikedStories] = useState<Record<string, boolean>>({});
  const [replyText, setReplyText] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const safeIndex = activeIndex ?? 0;
  const activeStory = stories[safeIndex] || stories[0];
  const slideCount = activeStory?.slides?.length || 1;
  const currentSlideId = activeStory?.slides?.[slideIndex]?.id || activeStory?.id;
  const isActiveOwnStory = Boolean(
    activeStory &&
      ((authUser?.id && activeStory.authorId === authUser.id) ||
        (authUser?.name && activeStory.name.trim().toLowerCase() === authUser.name.trim().toLowerCase()) ||
        (authUser?.username &&
          activeStory.name.trim().toLowerCase() === authUser.username.trim().toLowerCase()))
  );

  const { data: viewersData } = useGetPostViewersQuery(
    { postId: currentSlideId || '', limit: 50, offset: 0 },
    { skip: activeIndex === null || activeIndex === undefined || !isActiveOwnStory || !currentSlideId }
  );

  useEffect(() => {
    if (activeIndex === null || activeIndex === undefined || !currentSlideId || isActiveOwnStory) {
      return;
    }
    void incrementPostView({ postId: currentSlideId });
  }, [activeIndex, currentSlideId, incrementPostView, isActiveOwnStory]);

  const prev = useCallback(() => {
    if (slideIndex > 0) {
      setSlideIndex((i) => i - 1);
      return;
    }
    setSlideIndex(0);
    if (stories.length > 1) {
      onSelectIndex((safeIndex - 1 + stories.length) % stories.length);
    }
  }, [onSelectIndex, safeIndex, slideIndex, stories.length]);

  const next = useCallback(() => {
    if (slideIndex < slideCount - 1) {
      setSlideIndex((i) => i + 1);
      return;
    }
    setSlideIndex(0);
    if (safeIndex + 1 < stories.length) {
      onSelectIndex(safeIndex + 1);
    } else {
      onClose();
    }
  }, [onClose, onSelectIndex, safeIndex, slideCount, slideIndex, stories.length]);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: next,
    onSwipedRight: prev,
    trackMouse: true,
  });

  useEffect(() => {
    if (activeIndex === null || activeIndex === undefined) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, next, onClose, prev]);

  if (activeIndex === null || activeIndex === undefined) return null;
  const current = stories[activeIndex] || stories[0];
  const slideAudio = (current.slides?.[slideIndex] ?? current).audio;
  const syncedAgo = formatDistanceToNow(openedAt, { addSuffix: true });
  const isOwnStory =
    Boolean(authUser?.id && current.authorId === authUser.id) ||
    Boolean(authUser?.name && current.name.trim().toLowerCase() === authUser.name.trim().toLowerCase()) ||
    Boolean(
      authUser?.username && current.name.trim().toLowerCase() === authUser.username.trim().toLowerCase()
    );

  const openAuthor = () => {
    if (!current.authorId) return;
    onClose();
    onOpenProfile?.(current.authorId, current.username || current.name);
  };

  const handleDeleteCurrentStory = async () => {
    const targetId = current.slides?.[slideIndex]?.id || current.id;
    const ok = await runAction(
      deleteStory({ postId: targetId }),
      'Story deleted',
      'Could not delete this story'
    );
    if (!ok) return;
    dispatch(removeStoryById(targetId));
    onClose();
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Story" className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex flex-col md:flex-row bg-[#f7f7f7] dark:bg-[#0b0f1a]">
      {/* Close Button */}
      <div className="absolute top-6 left-[22px] z-20 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close story viewer"
          className="inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-white text-black shadow-md transition hover:scale-105 dark:bg-[#111827] dark:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Top Right Bell + Avatar Chrome matching Figma */}
      <div className="hidden md:flex absolute top-6 right-[22px] z-20 items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Notifications"
          className="relative inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-[#efefef] text-black dark:bg-[#111827] dark:text-white cursor-pointer"
        >
          <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[20px] w-[18px]" />
          <UnreadDot className="absolute top-[9px] right-[10px]" />
        </button>
        <img
          src={authUser?.avatar || defaultAvatar}
          alt={authUser?.name || authUser?.username || 'Profile'}
          className="h-[43px] w-[43px] rounded-full object-cover bg-[#f2eefd]"
        />
      </div>

      {/* Left Story Player */}
      <div className="relative flex min-w-0 flex-1 items-center justify-center p-6">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous story"
          className="absolute left-3 lg:left-[22px] z-[1030] inline-flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-white text-black shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:bg-neutral-50 lg:h-[55px] lg:w-[56px] dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <motion.div
          key={current.id}
          {...swipeHandlers}
          initial={{ opacity: 0.7, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.18 }}
          className="relative h-[66vh] w-full max-w-[440px] md:aspect-[685/916] md:h-[82dvh] md:w-auto md:max-w-[calc(100%-110px)] lg:max-w-[calc(100%-200px)]"
        >
          {/* The author, centred on the top edge of the picture (web) */}
          <button
            type="button"
            onClick={openAuthor}
            aria-label={`Open ${current.username || current.name}`}
            className="absolute -top-10 left-1/2 z-[1010] hidden -translate-x-1/2 cursor-pointer md:block"
          >
            <img
              src={current.avatar || defaultAvatar}
              alt=""
              className="h-[84px] w-[84px] rounded-full border-[6px] border-white bg-[#f2eefd] object-cover lg:h-[104px] lg:w-[104px] dark:border-[#1e293b]"
            />
            {current.verified && (
              <span className="absolute right-0 bottom-1">
                <VerifiedBadge size={24} />
              </span>
            )}
          </button>
          {/* Instagram-style Top Overlay Header (below progress bars) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-none absolute inset-x-1 top-1 z-[1000] rounded-t-[24px] md:inset-x-2 md:top-2 md:rounded-t-[20px] bg-gradient-to-b from-black/75 via-black/30 to-transparent px-4 pt-6 pb-8"
          >
            <div className="pointer-events-auto flex items-center justify-between gap-2 md:justify-end">
              <button
                type="button"
                onClick={openAuthor}
                className="flex min-w-0 items-center gap-2.5 text-left transition hover:opacity-85 cursor-pointer md:hidden"
              >
                <img
                  src={current.avatar || defaultAvatar}
                  alt={current.name}
                  className="h-9 w-9 shrink-0 rounded-full border border-white/40 object-cover bg-[#f2eefd]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13px] font-semibold text-white drop-shadow-xs">
                      {current.username || current.name}
                    </span>
                    {current.verified && <VerifiedBadge size={14} />}
                    <span className="shrink-0 text-[12px] font-normal text-white/75">
                      {current.slides?.[slideIndex]?.time || current.time}
                    </span>
                  </div>
                  {(current.slides?.[slideIndex]?.location || current.location) && (
                    <p className="truncate text-[11px] text-white/80">
                      {current.slides?.[slideIndex]?.location || current.location}
                    </p>
                  )}
                </div>
              </button>

              <div className="relative flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStoryMuted((m) => !m)}
                  aria-label={storyMuted ? 'Unmute story' : 'Mute story'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:bg-white/15 cursor-pointer"
                >
                  {storyMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setStoryPaused((p) => !p)}
                  aria-label={storyPaused ? 'Play story' : 'Pause story'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:bg-white/15 cursor-pointer"
                >
                  {storyPaused ? <Play className="h-4 w-4 fill-white" /> : <Pause className="h-4 w-4 fill-white" />}
                </button>
                <button
                  type="button"
                  onClick={() => setStoryMenuOpen((o) => !o)}
                  aria-label="Story options"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:bg-white/15 cursor-pointer"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                {storyMenuOpen && (
                  <div className="animate-[infliq-pop-in_0.14s_ease-out] absolute right-0 top-9 z-[1020] w-44 rounded-[14px] border border-white/15 bg-[#1a182b]/95 p-1.5 text-xs text-white shadow-xl backdrop-blur-md">
                    {current.authorId && (
                      <button
                        type="button"
                        onClick={() => {
                          setStoryMenuOpen(false);
                          onClose();
                          onOpenProfile?.(current.authorId as string, current.username || current.name);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
                      >
                        <User className="h-3.5 w-3.5" />
                        <span>View profile</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(window.location.href);
                        setStoryMenuOpen(false);
                        toast.success('Story link copied');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Copy link</span>
                    </button>
                    {isOwnStory && (
                      <button
                        type="button"
                        onClick={() => {
                          setStoryMenuOpen(false);
                          void handleDeleteCurrentStory();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete story</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {autoPlayStories || (current.slides && current.slides.length > 1) ? (
            <div className="h-full w-full overflow-hidden rounded-[28px] border-[4px] border-white bg-black shadow-xl md:border-8 md:shadow-[0_3px_6px_rgba(0,0,0,0.25)] md:[&_div:has(>img)]:h-full! md:[&_div:has(>img)]:w-full! md:[&_img]:h-full! md:[&_img]:w-full! md:[&_img]:max-w-none! md:[&_img]:object-cover dark:border-[#111827] md:dark:border-[#1e293b]">
              <Stories
                key={`${current.id}-${slideIndex}`}
                currentIndex={Math.min(slideIndex, Math.max(0, (current.slides?.length || 1) - 1))}
                stories={
                  current.slides && current.slides.length > 0
                    ? current.slides.map((slide) => ({
                        url: slide.image,
                      }))
                    : [
                        {
                          url: current.image,
                        },
                      ]
                }
                defaultInterval={viewersOpen || commentsOpen || storyPaused ? 999_999 : 4500}
                isPaused={viewersOpen || commentsOpen || storyPaused}
                width="100%"
                height="100%"
                onStoryEnd={() => {
                  if (slideIndex < slideCount - 1) setSlideIndex((i) => i + 1);
                }}
                onAllStoriesEnd={() => {
                  next();
                }}
              />
            </div>
          ) : (
            <img
              src={current.image}
              alt={current.name}
              onClick={() => setAutoPlayStories(true)}
              title="Click to play story sequence"
              className="h-full w-full cursor-pointer rounded-[28px] border-[4px] border-white object-cover shadow-xl md:border-8 dark:border-[#111827] md:dark:border-[#1e293b]"
            />
          )}
          <span className="sr-only">{syncedAgo}</span>
          {currentSlideId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCommentsOpen(true);
              }}
              className={`absolute right-4 z-[1000] inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3.5 py-2 text-xs font-semibold text-white hover:bg-black/80 cursor-pointer ${
                isOwnStory ? 'bottom-4' : 'bottom-16'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" /> Replies
            </button>
          )}
          {slideAudio && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-[76px] left-4 z-[1000] max-w-[calc(100%-32px)]"
            >
              <PostMusic key={currentSlideId} audio={slideAudio} onMedia />
            </div>
          )}
          {commentsOpen && currentSlideId && (
            <StoryCommentsPanel
              storyId={currentSlideId}
              isOwner={isOwnStory}
              onClose={() => setCommentsOpen(false)}
            />
          )}
          {!isOwnStory && currentSlideId && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const text = replyText.trim();
                if (!text) return;
                setReplyText('');
                try {
                  await addStoryComment({ storyId: currentSlideId, body: text }).unwrap();
                  toast.success('Reply sent');
                } catch (error) {
                  setReplyText(text);
                  toast.error(errorMessage(error, 'Could not send reply'));
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-4 bottom-4 z-[1000] flex items-center gap-2.5"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onFocus={() => setStoryPaused(true)}
                onBlur={() => setStoryPaused(false)}
                placeholder={`Reply to ${current.username || current.name}...`}
                className="h-10 min-w-0 flex-1 rounded-full border border-white/60 bg-black/30 px-4 text-xs text-white placeholder:text-white/85 backdrop-blur-md outline-none focus:border-white"
              />
              <button
                type="button"
                onClick={() => {
                  const nextLiked = !likedStories[currentSlideId];
                  setLikedStories((prev) => ({ ...prev, [currentSlideId]: nextLiked }));
                  void runOrUndo(
                    syncStoryLike({ postId: currentSlideId, unlike: !nextLiked }),
                    () => setLikedStories((prev) => ({ ...prev, [currentSlideId]: !nextLiked })),
                    'Could not update your like'
                  );
                }}
                aria-label="Like story"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:scale-110 cursor-pointer"
              >
                <Heart
                  className={`h-5 w-5 ${
                    likedStories[currentSlideId] ? 'fill-[#ff3b5c] text-[#ff3b5c]' : ''
                  }`}
                />
              </button>
              <button
                type="submit"
                aria-label="Send story reply"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:scale-110 cursor-pointer"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          )}
          {isOwnStory && (() => {
            const viewersList = viewersData?.viewers ?? current.viewers ?? [];
            const seenCount =
              viewersData?.viewersCount ??
              viewersList.length ??
              current.viewersCount ??
              current.viewsCount ??
              0;
            const totalViews = viewersData?.viewsCount ?? current.viewsCount ?? seenCount;
            return (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewersOpen(true);
                  }}
                  className="absolute bottom-4 left-4 z-[1000] inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/65 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/80 cursor-pointer"
                >
                  {viewersList.length > 0 ? (
                    <span className="flex -space-x-1.5">
                      {viewersList.slice(0, 3).map((v, vi) => (
                        <img
                          key={v.id || vi}
                          src={resolveMediaUrl(v.avatar, true) || defaultAvatar}
                          alt=""
                          className="h-5 w-5 rounded-full border border-white object-cover bg-[#f2eefd]"
                        />
                      ))}
                    </span>
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-[#c4b5fd]" />
                  )}
                  <span>Seen by {seenCount}</span>
                </button>

                {viewersOpen && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewersOpen(false);
                    }}
                    className="absolute inset-0 z-[1010] flex items-end overflow-hidden rounded-[28px] bg-black/45 backdrop-blur-[2px]"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="animate-[infliq-pop-in_0.18s_ease-out] flex max-h-[72%] w-full flex-col rounded-t-[26px] border-t border-black/10 bg-white text-black shadow-2xl dark:border-white/15 dark:bg-[#16142a] dark:text-white"
                    >
                      <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-black/15 dark:bg-white/20" />
                      <div className="flex items-center justify-between border-b border-black/5 px-5 py-3 dark:border-white/10">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]">
                            <Eye className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-bold leading-tight">Seen by {seenCount}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {totalViews} total {totalViews === 1 ? 'view' : 'views'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewersOpen(false)}
                          aria-label="Close viewers"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
                        {viewersList.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-8 text-center">
                            <span className="mb-2.5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff]">
                              <Eye className="h-5 w-5" />
                            </span>
                            <p className="text-sm font-semibold">
                              {seenCount > 0 ? `${seenCount} view(s) recorded` : 'No viewers yet'}
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              People who view your story will appear here.
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-black/5 dark:divide-white/10">
                            {viewersList.map((v, vi) => (
                              <div
                                key={v.id || vi}
                                className="flex items-center justify-between gap-3 py-2.5"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!v.id) return;
                                    setViewersOpen(false);
                                    onOpenProfile?.(v.id, v.username || v.name);
                                  }}
                                  className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-80 cursor-pointer"
                                >
                                  <img
                                    src={resolveMediaUrl(v.avatar, true) || defaultAvatar}
                                    alt={v.name || v.username || 'Viewer'}
                                    className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd] ring-1 ring-black/5 dark:ring-white/10"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1">
                                      <span className="truncate text-sm font-semibold">
                                        {v.name || v.username || 'Viewer'}
                                      </span>
                                      {v.isVerified && <VerifiedBadge size={14} />}
                                    </div>
                                    {v.username && (
                                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                        @{v.username}
                                      </p>
                                    )}
                                  </div>
                                </button>
                                <div className="flex shrink-0 items-center gap-2">
                                  {v.viewedAt && (
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                                      {formatDistanceToNow(new Date(v.viewedAt), { addSuffix: true })}
                                    </span>
                                  )}
                                  {v.id && onMessageUser && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setViewersOpen(false);
                                        onMessageUser(v.id as string, {
                                          name: v.name || v.username || 'Viewer',
                                          avatar: resolveMediaUrl(v.avatar, true),
                                        });
                                      }}
                                      aria-label={`Message ${v.name || v.username || 'viewer'}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-[#f2eefd] hover:text-[#5f03ff] dark:bg-white/10 dark:text-slate-200 cursor-pointer"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </motion.div>

        <button
          type="button"
          onClick={next}
          aria-label="Next story"
          className="absolute right-3 lg:right-[33px] z-[1030] inline-flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-white text-black shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:bg-neutral-50 lg:h-[55px] lg:w-[56px] dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {/* Right Stories Drawer directly on dashed separator */}
      <aside className="hidden md:flex w-[320px] lg:w-[37.85%] shrink-0 flex-col border-l border-dashed border-[#d9d9d9] pr-5 pl-[clamp(20px,6.7vw,116px)] pt-[clamp(84px,11.8dvh,132px)] pb-8 dark:border-white/15">
        <h2 className="text-[22px] leading-[29px] font-bold text-black dark:text-white">Stories</h2>

        <button
          type="button"
          onClick={onOpenCreateStory}
          className="mt-[30px] ml-0.5 flex items-center gap-7 text-left cursor-pointer group"
        >
          <span className="inline-flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#5f03ff] bg-[#5f03ff]/10 text-[#5f03ff] dark:text-[#a78bfa] transition group-hover:bg-[#f2eefd] dark:group-hover:bg-[#5f03ff]/15">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-[16px] font-medium text-black dark:text-white">
            Add your story
          </span>
        </button>

        <div className="mt-[52px] ml-[5px] space-y-[23px] overflow-y-auto pr-2 [scrollbar-width:none]">
          {stories.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSlideIndex(0);
                setViewersOpen(false);
                onSelectIndex(idx);
              }}
              className="flex w-full items-center gap-[clamp(10px,1.5vw,26px)] text-left transition hover:opacity-80 cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-[clamp(12px,1.75vw,30px)] 2xl:w-[185px]">
                <div className="relative shrink-0">
                  <span
                    className={`flex h-[50px] w-[50px] lg:h-16 lg:w-16 rounded-full bg-[linear-gradient(180deg,#e7fb05_0%,#7d7f80_50%,#1303fc_100%)] p-[2.5px] ${
                      idx === activeIndex ? 'shadow-[0_0_0_2px_rgba(95,3,255,0.35)]' : ''
                    }`}
                  >
                    <img
                      src={s.avatar || defaultAvatar}
                      alt={s.name}
                      className="h-full w-full rounded-full border-[3px] border-[#f7f7f7] bg-[#f2eefd] object-cover dark:border-[#0b0f1a]"
                    />
                  </span>
                  {s.verified && (
                    <span className="absolute -right-0.5 -bottom-0.5">
                      <VerifiedBadge size={14} />
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-black dark:text-white">
                    {s.name}
                  </p>
                  <p className="truncate text-[12px] leading-[15px] text-[#737373] dark:text-slate-400">
                    {s.location}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 whitespace-nowrap border-l border-[#e4e4ec] pl-3 2xl:pl-5 dark:border-white/15">
                <span className="text-[12px] font-medium text-[#5f03ff] dark:text-[#a78bfa]">
                  {s.count}{' '}
                  <span className="font-normal text-[#8e8e93]">{s.time}</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
