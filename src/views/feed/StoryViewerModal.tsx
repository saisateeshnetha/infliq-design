/**
 * @module views/feed/StoryViewerModal.tsx
 * Feed, stories, and buzz view component (StoryViewerModal).
 */
import { useCallback, useEffect, useState } from 'react';
import Stories from 'react-insta-stories';
import { motion } from 'framer-motion';
import { useSwipeable } from 'react-swipeable';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { X, ChevronLeft, ChevronRight, Plus, Trash2, Eye, MessageCircle, Heart, Pause, Play, Send } from 'lucide-react';
import logoBlack from '../../assets/logo-black.svg';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { FIGMA_ICONS } from '../../models/MediaModel';
import {
  useDeleteFeedPostMutation,
  useGetPostViewersQuery,
  useIncrementPostViewMutation,
  useSyncFeedCommentMutation,
  useSyncFeedLikeMutation,
} from '../../services/infliqApi';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { removeStoryById } from '../../store/slices/feedSlice';
import type { StoryItem } from '../../types';
import { FigmaIcon } from '../components/FigmaIcon';
import { VerifiedBadge } from '../components/VerifiedBadge';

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
  const [syncStoryComment] = useSyncFeedCommentMutation();
  const [openedAt] = useState(() => Date.now());
  const [autoPlayStories, setAutoPlayStories] = useState(true);
  const [storyPaused, setStoryPaused] = useState(false);
  const [likedStories, setLikedStories] = useState<Record<string, boolean>>({});
  const [replyText, setReplyText] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [viewersOpen, setViewersOpen] = useState(false);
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
  const syncedAgo = formatDistanceToNow(openedAt, { addSuffix: true });
  const isOwnStory =
    Boolean(authUser?.id && current.authorId === authUser.id) ||
    Boolean(authUser?.name && current.name.trim().toLowerCase() === authUser.name.trim().toLowerCase()) ||
    Boolean(
      authUser?.username && current.name.trim().toLowerCase() === authUser.username.trim().toLowerCase()
    );

  const handleDeleteCurrentStory = async () => {
    const targetId = current.slides?.[slideIndex]?.id || current.id;
    try {
      await deleteStory({ postId: targetId }).unwrap();
    } catch {
      // remove locally
    }
    dispatch(removeStoryById(targetId));
    toast.success('Story deleted');
    onClose();
  };

  return (
    <div className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex flex-col md:flex-row bg-[#f7f7f7] dark:bg-[#0c0a1d]">
      {/* Close & Delete Buttons */}
      <div className="absolute top-6 left-6 z-20 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close story viewer"
          className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white text-black shadow-md transition hover:scale-105 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setStoryPaused((p) => !p)}
          aria-label={storyPaused ? 'Resume story' : 'Pause story'}
          title={storyPaused ? 'Resume story' : 'Pause story'}
          className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white text-black shadow-md transition hover:scale-105 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
        >
          {storyPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
        {isOwnStory && (
          <button
            type="button"
            onClick={handleDeleteCurrentStory}
            aria-label="Delete story"
            title="Delete story"
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white text-[#e11d48] shadow-md transition hover:scale-105 dark:bg-[#1e1d30] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Top Right Bell + Avatar Chrome matching Figma */}
      <div className="hidden md:flex absolute top-6 right-8 z-20 items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Notifications"
          className="relative inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#efefef] text-black dark:bg-[#1e1d30] dark:text-white cursor-pointer"
        >
          <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[20px] w-[18px]" />
          <span className="absolute top-[9px] right-[10px] h-2 w-2 rounded-full bg-[#ff049f]" />
        </button>
        <img
          src={authUser?.avatar || logoBlack}
          alt={authUser?.name || authUser?.username || 'Profile'}
          className="h-[42px] w-[42px] rounded-full object-cover bg-[#f2eefd]"
        />
      </div>

      {/* Left Story Player */}
      <div className="relative flex flex-1 items-center justify-center p-6">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous story"
          className="absolute left-6 z-10 inline-flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-white text-black shadow-sm transition hover:bg-neutral-50 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <motion.div
          key={current.id}
          {...swipeHandlers}
          initial={{ opacity: 0.7, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.18 }}
          className="relative h-[66vh] md:h-[78vh] w-full max-w-[440px]"
        >
          <div className="absolute -top-7 left-1/2 z-10 -translate-x-1/2">
            <div className="relative">
              <img
                src={current.avatar}
                alt={current.name}
                className="h-[68px] w-[68px] rounded-full border-[4px] border-white object-cover shadow-md dark:border-[#1e1d30]"
              />
              {current.verified && (
                <span className="absolute right-0 bottom-0">
                  <VerifiedBadge size={20} />
                </span>
              )}
            </div>
          </div>

          {autoPlayStories || (current.slides && current.slides.length > 1) ? (
            <div className="h-full w-full overflow-hidden rounded-[28px] border-[4px] border-white shadow-xl dark:border-[#1e1d30]">
              <Stories
                key={`${current.id}-${slideIndex}`}
                currentIndex={Math.min(slideIndex, Math.max(0, (current.slides?.length || 1) - 1))}
                stories={
                  current.slides && current.slides.length > 1
                    ? current.slides.map((slide) => ({
                        url: slide.image,
                        header: {
                          heading: current.name,
                          subheading: `${slide.location} · ${slide.time}`,
                          profileImage: current.avatar,
                        },
                      }))
                    : stories.slice(safeIndex).map((s) => ({
                        url: s.image,
                        header: {
                          heading: s.name,
                          subheading: s.location,
                          profileImage: s.avatar,
                        },
                      }))
                }
                defaultInterval={viewersOpen || storyPaused ? 999_999 : 4500}
                isPaused={viewersOpen || storyPaused}
                width="100%"
                height="100%"
                onStoryEnd={() => {
                  if (slideIndex < slideCount - 1) setSlideIndex((i) => i + 1);
                }}
                onAllStoriesEnd={() => {
                  if (current.slides && current.slides.length > 1) {
                    next();
                  } else {
                    onClose();
                  }
                }}
              />
            </div>
          ) : (
            <img
              src={current.image}
              alt={current.name}
              onClick={() => setAutoPlayStories(true)}
              title="Click to play story sequence"
              className="h-full w-full cursor-pointer rounded-[28px] border-[4px] border-white object-cover shadow-xl dark:border-[#1e1d30]"
            />
          )}
          <span className="sr-only">{syncedAgo}</span>
          {!isOwnStory && currentSlideId && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const text = replyText.trim();
                if (!text) return;
                setReplyText('');
                try {
                  await syncStoryComment({ postId: currentSlideId, text }).unwrap();
                } catch {
                  // optimistic feedback
                }
                toast.success('Reply sent');
              }}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-4 bottom-4 z-[1000] flex items-center gap-2 rounded-full border border-white/25 bg-black/55 px-3 py-1.5 backdrop-blur-md"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onFocus={() => setStoryPaused(true)}
                onBlur={() => setStoryPaused(false)}
                placeholder="Send message..."
                className="min-w-0 flex-1 bg-transparent px-1.5 text-xs text-white placeholder:text-white/70 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const nextLiked = !likedStories[currentSlideId];
                  setLikedStories((prev) => ({ ...prev, [currentSlideId]: nextLiked }));
                  void syncStoryLike({ postId: currentSlideId, unlike: !nextLiked });
                }}
                aria-label="Like story"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:scale-110 cursor-pointer"
              >
                <Heart
                  className={`h-4 w-4 ${
                    likedStories[currentSlideId] ? 'fill-[#ff3b5c] text-[#ff3b5c]' : ''
                  }`}
                />
              </button>
              <button
                type="submit"
                aria-label="Send story reply"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#5f03ff] text-white transition hover:bg-[#4900cc] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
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
                          src={resolveMediaUrl(v.avatar, true) || logoBlack}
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
                                    src={resolveMediaUrl(v.avatar, true) || logoBlack}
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
          className="absolute right-6 z-10 inline-flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-white text-black shadow-sm transition hover:bg-neutral-50 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Right Stories Drawer directly on dashed separator */}
      <aside className="hidden md:flex w-[420px] lg:w-[460px] shrink-0 flex-col border-l border-dashed border-[#d9d9d9] px-10 pt-24 pb-8 dark:border-white/15">
        <h2 className="text-[18px] font-bold text-black dark:text-white">Stories</h2>

        <button
          type="button"
          onClick={onOpenCreateStory}
          className="mt-6 flex items-center gap-4 text-left cursor-pointer group"
        >
          <span className="inline-flex h-[54px] w-[54px] items-center justify-center rounded-full border-2 border-dashed border-[#5f03ff] text-[#5f03ff] transition group-hover:bg-[#f2eefd] dark:group-hover:bg-[#5f03ff]/15">
            <Plus className="h-6 w-6" />
          </span>
          <span className="text-[14.5px] font-medium text-black dark:text-white">
            Add your story
          </span>
        </button>

        <div className="mt-7 space-y-4 overflow-y-auto pr-2">
          {stories.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectIndex(idx)}
              className="flex w-full items-center justify-between py-1 text-left transition hover:opacity-80 cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="relative">
                  <img
                    src={s.avatar}
                    alt={s.name}
                    className={`h-[48px] w-[48px] rounded-full border-2 object-cover ${
                      idx === activeIndex
                        ? 'border-[#5f03ff]'
                        : 'border-[#5f03ff]/75'
                    }`}
                  />
                  {s.verified && (
                    <span className="absolute -right-0.5 -bottom-0.5">
                      <VerifiedBadge size={14} />
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-black dark:text-white">
                    {s.name}
                  </p>
                  <p className="text-[12px] text-[#737373] dark:text-slate-400">
                    {s.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-l border-[#e4e4ec] pl-3 dark:border-white/15">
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
