/**
 * @module views/feed/FeedView.tsx
 * Feed, stories, and buzz view component (FeedView).
 */
import { useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { useSwipeable } from 'react-swipeable';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { MoreVertical, Plus, LayoutGrid, Smartphone, ChevronLeft, ChevronRight, Heart, MapPin, BarChart3, X } from 'lucide-react';
import defaultAvatar from '../../assets/default-avatar.svg';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { FIGMA_ICONS } from '../../models/MediaModel';
import { editCaptionSchema, validateWithSchema } from '../../schemas/validationSchemas';
import {
  useDeleteCommentMutation,
  useDeleteFeedPostMutation,
  useGetPostCommentsQuery,
  useLazyGetPostCommentsQuery,
  useShareExplorePostMutation,
  useSubmitContentReportMutation,
  useSyncCommentLikeMutation,
  useSyncFeedCommentMutation,
  useSyncToggleSaveVideoMutation,
  useUpdateFeedPostMutation,
} from '../../services/infliqApi';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { removePostById } from '../../store/slices/feedSlice';
import type { FeedPost, StoryItem } from '../../types';
import { EngagementBar } from '../components/EngagementBar';
import { EmptyState } from '../components/common';
import { FigmaIcon } from '../components/FigmaIcon';
import { VerifiedBadge } from '../components/VerifiedBadge';

function PostMediaGrid({
  post,
  onOpenPostModal,
  onDoubleTapLike,
}: {
  post: FeedPost;
  onOpenPostModal: (post: FeedPost) => void;
  onDoubleTapLike: () => void;
}) {
  const imgs = (post.images || []).filter(Boolean);
  const [slideIdx, setSlideIdx] = useState(0);
  const clickTimerRef = useRef<number | null>(null);
  const videoMedia = post.media?.find((m) => m.kind === 'video');
  const videoSrc =
    videoMedia?.hls_url ||
    videoMedia?.cdn_url ||
    post.videoUrl ||
    imgs.find((u) => /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(u));

  const safeSlideIdx = imgs.length > 0 ? Math.min(slideIdx, imgs.length - 1) : 0;
  const goPrevSlide = () => setSlideIdx((i) => Math.max(0, i - 1));
  const goNextSlide = () => setSlideIdx((i) => Math.min(imgs.length - 1, i + 1));
  const swipeHandlers = useSwipeable({
    onSwipedLeft: goNextSlide,
    onSwipedRight: goPrevSlide,
    trackMouse: true,
    preventScrollOnSwipe: true,
  });

  const handleMediaClick = () => {
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      onDoubleTapLike();
      return;
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      onOpenPostModal(post);
    }, 220);
  };

  if (videoSrc) {
    const posterImg =
      videoMedia?.thumbnail_url || imgs.find((u) => !/\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(u));
    return (
      <div
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDoubleTapLike();
        }}
        className="mb-4 h-[260px] sm:h-[420px] w-full overflow-hidden rounded-[20px] bg-black"
      >
        <video
          src={videoSrc}
          poster={posterImg || undefined}
          controls
          muted
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (imgs.length === 0) {
    return null;
  }

  if (imgs.length === 1) {
    return (
      <div
        onClick={handleMediaClick}
        className="mb-4 flex max-h-[540px] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#f4f4f8] dark:bg-[#121024] cursor-pointer"
      >
        <img
          src={imgs[0]}
          alt=""
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="max-h-[540px] w-full object-contain transition duration-300"
        />
      </div>
    );
  }

  return (
    <div
      {...swipeHandlers}
      onClick={handleMediaClick}
      className="group relative mb-4 flex h-[320px] sm:h-[480px] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#f4f4f8] dark:bg-[#121024] select-none cursor-pointer"
    >
      <img
        src={imgs[safeSlideIdx]}
        alt=""
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="h-full w-full object-contain transition duration-300"
      />

      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
        {safeSlideIdx + 1} / {imgs.length}
      </span>

      {safeSlideIdx > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrevSlide();
          }}
          aria-label="Previous image"
          className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-black shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 hover:bg-white dark:bg-[#111827]/90 dark:text-white cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      {safeSlideIdx < imgs.length - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNextSlide();
          }}
          aria-label="Next image"
          className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-black shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 hover:bg-white dark:bg-[#111827]/90 dark:text-white cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 backdrop-blur-xs">
        {imgs.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to image ${i + 1}`}
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx(i);
            }}
            className={`h-1.5 rounded-full transition cursor-pointer ${
              i === safeSlideIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function PostCard({
  post,
  onOpenPostModal,
  onToggleLike,
  onOpenProfile,
  onSharePost,
  onSelectHashtag,
}: {
  post: FeedPost;
  onOpenPostModal: (post: FeedPost) => void;
  onToggleLike: (postId: string) => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  onSharePost?: (post: FeedPost) => void;
  onSelectHashtag?: (tag: string) => void;
}) {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((s) => s.auth.user);
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const savedPost = savedOverride ?? Boolean(post.saved);
  const [menuOpen, setMenuOpen] = useState(false);
  const [doubleTapHeart, setDoubleTapHeart] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);
  const [localCaption, setLocalCaption] = useState<string | null>(null);
  const [hideLikes, setHideLikes] = useState(false);
  const [commentsOff, setCommentsOff] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [inlineComment, setInlineComment] = useState('');
  const [localInlineComments, setLocalInlineComments] = useState<FeedPost['comments']>([]);
  const [replyingTo, setReplyingTo] = useState<{ id: string; author: string } | null>(null);
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [repliesByParentId, setRepliesByParentId] = useState<
    Record<string, NonNullable<FeedPost['comments']>>
  >({});
  const { data: postCommentsData, refetch: refetchComments } = useGetPostCommentsQuery(
    { postId: post.id, sort: 'newest' },
    { skip: !commentsOpen }
  );
  const [fetchReplies] = useLazyGetPostCommentsQuery();
  const [toggleSavePost] = useSyncToggleSaveVideoMutation();
  const [syncComment] = useSyncFeedCommentMutation();
  const [syncCommentLike] = useSyncCommentLikeMutation();
  const [deleteComment] = useDeleteCommentMutation();
  const [sharePostMutation] = useShareExplorePostMutation();
  const [updatePost] = useUpdateFeedPostMutation();
  const [deletePost] = useDeleteFeedPostMutation();
  const [reportPost] = useSubmitContentReportMutation();

  const toggleCommentLike = (cid: string) => {
    const nextLiked = !likedComments[cid];
    setLikedComments((prev) => ({ ...prev, [cid]: nextLiked }));
    void syncCommentLike({ commentId: cid, unlike: !nextLiked });
  };

  const toggleReplies = async (parentId: string) => {
    const nextOpen = !expandedReplies[parentId];
    setExpandedReplies((prev) => ({ ...prev, [parentId]: nextOpen }));
    if (nextOpen && !repliesByParentId[parentId]) {
      try {
        const res = await fetchReplies({ postId: post.id, parentId, sort: 'newest' }).unwrap();
        const mapped = (Array.isArray(res?.comments) ? res.comments : []).map((raw) => {
          const r = raw as Record<string, unknown>;
          const authorObj = (r.author as Record<string, unknown> | undefined) ?? {};
          return {
            id: String(r.id || ''),
            author: String(authorObj.name || authorObj.username || 'User'),
            avatar: resolveMediaUrl(String(authorObj.avatar || ''), true),
            time:
              r.created_at || r.createdAt
                ? new Date(String(r.created_at || r.createdAt)).toLocaleDateString()
                : 'Just now',
            text: String(r.body || r.text || ''),
            likes: Number(r.likesCount ?? 0),
            replies: Number(r.repliesCount ?? 0),
          };
        });
        setRepliesByParentId((prev) => ({ ...prev, [parentId]: mapped }));
      } catch {
        // ignore reply fetch errors
      }
    }
  };

  const apiComments: FeedPost['comments'] = Array.isArray(postCommentsData?.comments)
    ? (postCommentsData.comments as Array<Record<string, unknown>>).map((c) => {
        const authorObj = (c.author as Record<string, unknown> | undefined) ?? {};
        return {
          id: String(c.id || ''),
          author: String(authorObj.name || authorObj.username || 'User'),
          avatar: resolveMediaUrl(String(authorObj.avatar || ''), true),
          time:
            c.created_at || c.createdAt
              ? new Date(String(c.created_at || c.createdAt)).toLocaleDateString()
              : 'Just now',
          text: String(c.body || c.text || ''),
          likes: Number(c.likesCount ?? 0),
          replies: Number(c.repliesCount ?? 0),
        };
      })
    : [];
  const apiCommentSigs = new Set(apiComments.map((c) => `${c.author}:${c.text}`));
  const displayedComments = [
    ...localInlineComments.filter((c) => !apiCommentSigs.has(`${c.author}:${c.text}`)),
    ...apiComments,
    ...(post.comments || []).filter((c) => !apiCommentSigs.has(`${c.author}:${c.text}`)),
  ];

  const isOwnPost =
    Boolean(authUser?.id && post.authorId === authUser.id) ||
    post.author === authUser?.name ||
    post.author === authUser?.username;
  const displayedCaption = localCaption ?? post.caption;

  return (
    <article className="overflow-hidden rounded-[25px] border border-[#e8e8ee] bg-white p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#111827]">
      {/* Author Row */}
      <div className="mb-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => post.authorId && onOpenProfile?.(post.authorId, post.author)}
          className="flex items-center gap-3 text-left cursor-pointer hover:opacity-80"
        >
          <img
            src={post.avatar || defaultAvatar}
            alt={post.author}
            onError={(e) => {
              e.currentTarget.src = defaultAvatar;
            }}
            className="h-11 w-11 rounded-full object-cover bg-[#f2eefd] p-0.5 dark:bg-[#16132b]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[15px] font-semibold text-black dark:text-white">
                {post.author}
              </span>
              {post.verified && <VerifiedBadge size={17} />}
            </div>
            {post.location && (
              <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#737373] dark:text-slate-400">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate max-w-[180px]">{post.location}</span>
              </p>
            )}
          </div>
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Post options"
            className={`inline-flex h-9 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition cursor-pointer ${
              savedPost
                ? 'bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]'
                : 'w-9 bg-[#f4f4f6] text-black hover:bg-black/10 dark:bg-white/10 dark:text-slate-200'
            }`}
          >
            <MoreVertical className="h-4 w-4" />
            {savedPost && <span>Saved</span>}
          </button>
          {menuOpen && (
            <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-10 z-20 w-44 rounded-[14px] border border-black/10 bg-white p-1.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#111827]">
              <button
                type="button"
                onClick={() => {
                  const next = !savedPost;
                  setSavedOverride(next);
                  void toggleSavePost({ videoId: post.id, unsave: !next });
                  toast.success(next ? 'Post saved' : 'Removed from saved');
                  setMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
              >
                {savedPost ? 'Unsave post' : 'Save post'}
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(`${window.location.origin}/feed?post=${encodeURIComponent(post.id)}`);
                  toast.success('Post link copied');
                  setMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
              >
                Copy link
              </button>
              {isOwnPost && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditCaption(displayedCaption);
                      setEditing(true);
                      setMenuOpen(false);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    Edit caption
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setInsightsOpen(true);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    View insights
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !hideLikes;
                      setHideLikes(next);
                      setMenuOpen(false);
                      toast.success(next ? 'Like count hidden' : 'Like count visible');
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    {hideLikes ? 'Unhide like count' : 'Hide like count'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !commentsOff;
                      setCommentsOff(next);
                      if (next) setCommentsOpen(false);
                      setMenuOpen(false);
                      toast.success(next ? 'Commenting turned off' : 'Commenting turned on');
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    {commentsOff ? 'Turn on commenting' : 'Turn off commenting'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      try {
                        await updatePost({ postId: post.id, isArchived: true }).unwrap();
                      } catch {
                        // remove locally if offline/mock
                      }
                      dispatch(removePostById(post.id));
                      toast.success('Post archived');
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    Archive post
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      try {
                        await deletePost({ postId: post.id }).unwrap();
                      } catch {
                        // remove locally even if offline/mock
                      }
                      dispatch(removePostById(post.id));
                      toast.success('Post deleted');
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                  >
                    Delete post
                  </button>
                </>
              )}
              {!isOwnPost && (
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    try {
                      await reportPost({
                        targetType: 'post',
                        targetId: post.id,
                        reason: 'User reported post from feed',
                      }).unwrap();
                    } catch {
                      // ignore
                    }
                    toast.success('Post reported');
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                >
                  Report post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="relative">
        <PostMediaGrid
          post={post}
          onOpenPostModal={onOpenPostModal}
          onDoubleTapLike={() => {
            if (!post.liked) {
              onToggleLike(post.id);
            }
            setDoubleTapHeart(true);
            window.setTimeout(() => setDoubleTapHeart(false), 700);
          }}
        />
        {doubleTapHeart && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <FigmaIcon
              src={FIGMA_ICONS.fingerLoveActive}
              mode="mask"
              className="h-20 w-16 text-[#ff049f] drop-shadow-[0_8px_24px_rgba(255,4,159,0.55)] animate-[infliq-pop-in_0.22s_ease-out]"
            />
          </div>
        )}
      </div>

      {editing ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const check = validateWithSchema(editCaptionSchema, { caption: editCaption });
            if (!check.success) {
              toast.error(check.error);
              return;
            }
            const trimmed = check.data.caption;
            setLocalCaption(trimmed);
            setEditing(false);
            try {
              await updatePost({ postId: post.id, caption: trimmed }).unwrap();
              toast.success('Post updated');
            } catch {
              toast.success('Caption updated locally');
            }
          }}
          className="mb-2 flex items-center gap-2"
        >
          <input
            type="text"
            value={editCaption}
            onChange={(e) => setEditCaption(e.target.value)}
            className="flex-1 rounded-xl border border-[#5f03ff] bg-transparent px-3 py-1.5 text-sm outline-none dark:text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#5f03ff] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-xl border border-black/15 px-3 py-1.5 text-xs font-semibold dark:border-white/20 cursor-pointer"
          >
            Cancel
          </button>
        </form>
      ) : (
        <p className="text-[14px] leading-relaxed text-[#1f1f1f] dark:text-slate-200">
          {displayedCaption}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-3">
        {post.hashtags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onSelectHashtag?.(tag)}
            className="text-[13.5px] font-medium text-[#5f03ff] hover:underline dark:text-[#a78bfa] cursor-pointer"
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="mt-3.5">
        <EngagementBar
          likes={hideLikes ? 0 : post.likes}
          liked={post.liked}
          saved={savedPost}
          commentsCount={commentsOff ? 0 : post.commentsCount + localInlineComments.length}
          reposts={post.reposts}
          shares={post.shares}
          onLike={() => onToggleLike(post.id)}
          onComment={() => {
            if (commentsOff) {
              toast('Commenting is turned off for this post');
              return;
            }
            setCommentsOpen((o) => !o);
          }}
          onRepost={() => {
            void sharePostMutation({ pinId: post.id, channel: 'in_app', note: 'Reposted' });
            toast.success('Reposted');
          }}
          onShare={() => onSharePost?.(post)}
          onSave={() => {
            const next = !savedPost;
            setSavedOverride(next);
            void toggleSavePost({ videoId: post.id, unsave: !next });
            toast.success(next ? 'Post saved' : 'Removed from saved');
          }}
        />
      </div>

      {commentsOpen && (
        <div className="mt-3 space-y-2.5 border-t border-black/5 pt-3 dark:border-white/10">
          {displayedComments.slice(0, 6).map((c) => {
            const cLiked = !!likedComments[c.id];
            const cReplies = repliesByParentId[c.id] || [];
            const isExpanded = !!expandedReplies[c.id];
            return (
              <div key={c.id} className="space-y-1.5">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="flex items-start gap-2.5">
                    <img
                      src={c.avatar || defaultAvatar}
                      alt={c.author}
                      className="h-6 w-6 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                    />
                    <div>
                      <p className="text-[#222] dark:text-slate-200">
                        <span className="font-bold text-black dark:text-white">{c.author}</span>{' '}
                        {c.text}
                      </p>
                      <div className="mt-0.5 flex items-center gap-3 text-[11px] text-[#777] dark:text-slate-400">
                        <span>{c.time}</span>
                        <button
                          type="button"
                          onClick={() => setReplyingTo({ id: c.id, author: c.author })}
                          className="font-semibold hover:text-[#5f03ff] cursor-pointer"
                        >
                          Reply
                        </button>
                        {(c.author === authUser?.name || c.author === authUser?.username) && (
                          <button
                            type="button"
                            onClick={async () => {
                              setLocalInlineComments((prev) => prev.filter((item) => item.id !== c.id));
                              try {
                                await deleteComment({ commentId: c.id }).unwrap();
                                void refetchComments();
                              } catch {
                                // ignore if local-only comment
                              }
                            }}
                            className="font-semibold text-rose-500 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                        {(c.replies > 0 || cReplies.length > 0) && (
                          <button
                            type="button"
                            onClick={() => void toggleReplies(c.id)}
                            className="font-semibold text-[#5f03ff] hover:underline cursor-pointer"
                          >
                            {isExpanded
                              ? 'Hide replies'
                              : `View replies (${c.replies || cReplies.length})`}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCommentLike(c.id)}
                    aria-label="Like comment"
                    className="flex shrink-0 items-center gap-1 text-[11px] text-[#777] hover:text-rose-500 cursor-pointer"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${cLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                    />
                    {(c.likes + (cLiked ? 1 : 0)) > 0 && (
                      <span>{c.likes + (cLiked ? 1 : 0)}</span>
                    )}
                  </button>
                </div>

                {isExpanded && cReplies.length > 0 && (
                  <div className="ml-8 space-y-1.5 border-l border-black/10 pl-3 dark:border-white/15">
                    {cReplies.map((r) => {
                      const rLiked = !!likedComments[r.id];
                      return (
                        <div key={r.id} className="flex items-start justify-between gap-2 text-xs">
                          <div className="flex items-start gap-2">
                            <img
                              src={r.avatar || defaultAvatar}
                              alt={r.author}
                              className="h-5 w-5 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                            />
                            <div>
                              <p className="text-[#222] dark:text-slate-200">
                                <span className="font-bold text-black dark:text-white">
                                  {r.author}
                                </span>{' '}
                                {r.text}
                              </p>
                              <span className="text-[10.5px] text-[#777] dark:text-slate-400">
                                {r.time}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCommentLike(r.id)}
                            aria-label="Like reply"
                            className="flex shrink-0 items-center gap-1 text-[11px] text-[#777] hover:text-rose-500 cursor-pointer"
                          >
                            <Heart
                              className={`h-3 w-3 ${rLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                            />
                            {(r.likes + (rLiked ? 1 : 0)) > 0 && (
                              <span>{r.likes + (rLiked ? 1 : 0)}</span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {replyingTo && (
            <div className="flex items-center justify-between rounded-lg bg-[#f4f0ff] px-3 py-1 text-[11px] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#c4b5fd]">
              <span>Replying to {replyingTo.author}</span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="font-semibold hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const text = inlineComment.trim();
              if (!text) return;
              const targetParent = replyingTo;
              const optimisticItem = {
                id: `ic-${Date.now()}`,
                author: authUser?.name || authUser?.username || 'You',
                avatar: authUser?.avatar || defaultAvatar,
                time: 'Just now',
                text,
                likes: 0,
                replies: 0,
              };
              if (targetParent) {
                setRepliesByParentId((prev) => ({
                  ...prev,
                  [targetParent.id]: [...(prev[targetParent.id] || []), optimisticItem],
                }));
                setExpandedReplies((prev) => ({ ...prev, [targetParent.id]: true }));
              } else {
                setLocalInlineComments((prev) => [optimisticItem, ...prev]);
              }
              setInlineComment('');
              setReplyingTo(null);
              try {
                await syncComment({
                  postId: post.id,
                  text,
                  parentId: targetParent?.id,
                }).unwrap();
                void refetchComments();
              } catch {
                // optimistic local comment stays visible
              }
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inlineComment}
              onChange={(e) => setInlineComment(e.target.value)}
              placeholder={replyingTo ? `Reply to ${replyingTo.author}...` : 'Write a comment...'}
              className="flex-1 rounded-full border border-[#e5e5ea] bg-[#f8f8fb] px-3.5 py-1.5 text-xs outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
            />
            <button
              type="submit"
              className="rounded-full bg-[#5f03ff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4900cc] cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      )}
      {insightsOpen && (
        <div
          onClick={() => setInsightsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.18s_ease-out] w-full max-w-[420px] rounded-[28px] bg-white p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-black dark:text-white">Post Insights</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {post.timeAgo || 'Recent post'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInsightsOpen(false)}
                aria-label="Close insights"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-black dark:bg-white/10 dark:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {displayedCaption && (
              <p className="mb-4 line-clamp-2 rounded-2xl bg-[#f7f7fa] px-3.5 py-2.5 text-xs text-slate-600 dark:bg-[#141226] dark:text-slate-300">
                {displayedCaption}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-black/5 bg-[#fafafa] p-3.5 dark:border-white/10 dark:bg-[#141226]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Likes</p>
                <p className="mt-1 text-xl font-bold text-black dark:text-white">{post.likes}</p>
              </div>
              <div className="rounded-2xl border border-black/5 bg-[#fafafa] p-3.5 dark:border-white/10 dark:bg-[#141226]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Comments</p>
                <p className="mt-1 text-xl font-bold text-black dark:text-white">{post.commentsCount}</p>
              </div>
              <div className="rounded-2xl border border-black/5 bg-[#fafafa] p-3.5 dark:border-white/10 dark:bg-[#141226]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Reposts</p>
                <p className="mt-1 text-xl font-bold text-black dark:text-white">{post.reposts}</p>
              </div>
              <div className="rounded-2xl border border-black/5 bg-[#fafafa] p-3.5 dark:border-white/10 dark:bg-[#141226]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Shares</p>
                <p className="mt-1 text-xl font-bold text-black dark:text-white">{post.shares}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#f2eefd]/70 px-4 py-3 text-xs dark:bg-[#5f03ff]/15">
              <span className="font-medium text-slate-700 dark:text-slate-200">Total Interactions</span>
              <span className="font-bold text-[#5f03ff] dark:text-[#b794ff]">
                {post.likes + post.commentsCount + post.reposts + post.shares}
              </span>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

interface FeedViewProps {
  stories: StoryItem[];
  posts: FeedPost[];
  mobileFeedMode: 'cards' | 'carousel';
  onChangeMobileFeedMode: (mode: 'cards' | 'carousel') => void;
  onOpenStory: (idx: number) => void;
  onOpenPostModal: (post: FeedPost) => void;
  onToggleLike: (postId: string) => void;
  onOpenCreateStory: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  onSharePost?: (post: FeedPost) => void;
  onSelectHashtag?: (tag: string) => void;
}

export function FeedView({
  stories,
  posts,
  mobileFeedMode,
  onChangeMobileFeedMode,
  onOpenStory,
  onOpenPostModal,
  onToggleLike,
  onOpenCreateStory,
  onOpenProfile,
  onSharePost,
  onSelectHashtag,
}: FeedViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [carouselFollowed, setCarouselFollowed] = useState(false);
  const [seenStoryIds, setSeenStoryIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('infliq_seen_stories');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [syncedAt] = useState(() => Date.now());
  const storiesScrollRef = useRef<HTMLDivElement>(null);
  const { ref: feedSentinelRef, inView: feedBottomReached } = useInView({ threshold: 0.2 });
  const relativeUpdatedLabel = formatDistanceToNow(syncedAt, { addSuffix: false });

  const scrollStoriesPrev = () => {
    storiesScrollRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
  };

  const scrollStoriesNext = () => {
    storiesScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  const post1 = posts[0];

  return (
    <div className="mx-auto w-full max-w-[776px] px-3 py-4 sm:px-5">
      {/* Mobile Feed Mode Switcher */}
      <div className="mb-3 flex md:hidden items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Feed layout
        </span>
        <div className="inline-flex rounded-full border border-black/10 bg-white p-0.5 dark:border-white/10 dark:bg-[#111827]">
          <button
            type="button"
            onClick={() => onChangeMobileFeedMode('cards')}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              mobileFeedMode === 'cards'
                ? 'bg-[#5f03ff] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <LayoutGrid className="h-3 w-3" /> Cards
          </button>
          <button
            type="button"
            onClick={() => onChangeMobileFeedMode('carousel')}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              mobileFeedMode === 'carousel'
                ? 'bg-[#5f03ff] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Smartphone className="h-3 w-3" /> Full-bleed
          </button>
        </div>
      </div>

      {/* Stories Strip */}
      <section className="group relative mb-6">
        <div
          ref={storiesScrollRef}
          className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1.5 pr-6"
        >
          {/* Add your's Story Tile */}
          <div className="flex w-[99px] shrink-0 flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCreateStory}
              className="flex h-[128px] w-[99px] flex-col items-center justify-center gap-2 rounded-[25px] bg-white p-2 shadow-[0px_4px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-[#5f03ff]/40 dark:bg-[#111827] cursor-pointer"
            >
              <div className="relative">
                {authUser?.avatar ? (
                  <img
                    src={authUser.avatar}
                    alt={authUser.name || authUser.username}
                    className="h-[52px] w-[52px] rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#5f03ff]/15 text-base font-bold text-[#5f03ff]">
                    {(authUser?.name || authUser?.username || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-white bg-[#5f03ff] text-white dark:border-[#111827]">
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </div>
              <span className="mt-1 text-[11.5px] font-medium text-black dark:text-slate-200">
                Add your&apos;s
              </span>
            </button>
            <span className="w-full truncate text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Your story
            </span>
          </div>

          {stories.map((story, idx) => {
            const isSeen = Boolean(seenStoryIds[story.id]);
            const handleLabel = `@${(story.username || story.name).replace(/^@/, '').replace(/\s+/g, '').toLowerCase()}`;
            return (
              <div key={story.id} className="flex w-[99px] shrink-0 flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSeenStoryIds((prev) => {
                      const next = { ...prev, [story.id]: true };
                      try {
                        localStorage.setItem('infliq_seen_stories', JSON.stringify(next));
                      } catch {
                        // ignore storage quota
                      }
                      return next;
                    });
                    onOpenStory(idx);
                  }}
                  className={`group relative h-[128px] w-[99px] overflow-hidden rounded-[25px] p-[2.5px] cursor-pointer ${
                    isSeen ? 'bg-slate-300 dark:bg-white/20' : ''
                  }`}
                  style={
                    isSeen
                      ? undefined
                      : {
                          backgroundImage:
                            'linear-gradient(155deg, #5f03ff 0%, #3b82f6 52%, #a3e635 100%)',
                        }
                  }
                >
                  <div className="relative h-full w-full overflow-hidden rounded-[22px] bg-gradient-to-br from-[#5f03ff]/20 via-[#3b82f6]/15 to-[#111827]">
                    {story.image && (
                      <img
                        src={story.image}
                        alt={story.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    )}
                    <img
                      src={story.avatar || defaultAvatar}
                      alt=""
                      className="absolute top-2 left-2 h-[32px] w-[32px] rounded-full border-2 border-white object-cover bg-white"
                    />
                  </div>
                </button>
                <span
                  className={`w-full truncate text-center text-[11px] font-medium ${
                    isSeen ? 'text-slate-400 dark:text-slate-500' : 'text-black dark:text-slate-200'
                  }`}
                >
                  {handleLabel}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={scrollStoriesPrev}
          aria-label="Scroll stories left"
          className="hidden md:flex absolute top-1/2 -left-2 z-10 -translate-y-1/2 h-[34px] w-[34px] items-center justify-center rounded-full border border-black/10 bg-white shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 dark:border-white/15 dark:bg-[#111827] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4 text-black/70 dark:text-white" />
        </button>

        <button
          type="button"
          onClick={scrollStoriesNext}
          aria-label="Scroll stories right"
          className="hidden md:flex absolute top-1/2 -right-2 z-10 -translate-y-1/2 h-[34px] w-[34px] items-center justify-center rounded-full border border-black/10 bg-white shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 dark:border-white/15 dark:bg-[#111827] cursor-pointer"
        >
          <ChevronRight className="h-4 w-4 text-black/70 dark:text-white" />
        </button>
      </section>

      {/* Mobile Full-Bleed Option 2 Variant */}
      {mobileFeedMode === 'carousel' && post1 && (
        <div className="mb-6 block md:hidden overflow-hidden rounded-3xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#111827]">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2.5">
              <img
                src={post1.avatar}
                alt={post1.author}
                className="h-9 w-9 rounded-full object-cover"
              />
              <span className="text-sm font-semibold text-black dark:text-white">
                {post1.author}
              </span>
              {post1.verified && <VerifiedBadge size={16} />}
            </div>
            <button
              type="button"
              onClick={() => setCarouselFollowed((f) => !f)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                carouselFollowed
                  ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                  : 'bg-[#5f03ff] text-white'
              }`}
            >
              {carouselFollowed ? 'Following' : '+ Follow'}
            </button>
          </div>
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <img
              src={post1.images[carouselIdx % post1.images.length]}
              alt=""
              onClick={() => setCarouselIdx((c) => (c + 1) % post1.images.length)}
              className="h-full w-full object-cover cursor-pointer"
            />
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {post1.images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCarouselIdx(i)}
                  className={`h-1.5 rounded-full transition cursor-pointer ${
                    i === carouselIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="px-4 py-2">
            <EngagementBar
              likes={post1.likes}
              liked={post1.liked}
              commentsCount={post1.commentsCount}
              reposts={post1.reposts}
              shares={post1.shares}
              onLike={() => onToggleLike(post1.id)}
              onComment={() => onOpenPostModal(post1)}
            />
          </div>
        </div>
      )}

      {/* Main Feed Stream */}
      <div className={`space-y-6 ${mobileFeedMode === 'carousel' ? 'hidden md:block' : ''}`}>
        {posts.length === 0 ? (
          <EmptyState
            title="No posts yet"
            description="Follow creators or create your first post to see updates in your feed."
          />
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onOpenPostModal={onOpenPostModal}
              onToggleLike={onToggleLike}
              onOpenProfile={onOpenProfile}
              onSharePost={onSharePost}
              onSelectHashtag={onSelectHashtag}
            />
          ))
        )}

        <div
          ref={feedSentinelRef}
          className="py-2 text-center text-[11.5px] text-[#8e8e93] dark:text-slate-500"
        >
          {feedBottomReached ? `Feed synced · ${relativeUpdatedLabel}` : 'Scroll for more updates'}
        </div>
      </div>
    </div>
  );
}
