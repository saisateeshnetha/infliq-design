/**
 * @module views/feed/PostDetailModal.tsx
 * Feed, stories, and buzz view component (PostDetailModal).
 */
import { useEffect, useRef, useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import toast from 'react-hot-toast';
import { X, ChevronLeft, ChevronRight, MoreHorizontal, Maximize2 } from 'lucide-react';
import defaultAvatar from '../../assets/default-avatar.svg';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { FIGMA_ICONS } from '../../models/MediaModel';
import {
  useGetPostCommentsQuery,
  useLazyGetPostCommentsQuery,
  useSyncCommentLikeMutation,
  useSyncFeedCommentMutation,
} from '../../services/infliqApi';
import { useAppSelector } from '../../store/hooks';
import type { FeedPost } from '../../types';
import { EngagementBar } from '../components/EngagementBar';
import { FigmaIcon } from '../components/FigmaIcon';
import { VerifiedBadge } from '../components/VerifiedBadge';

interface PostDetailModalProps {
  post: FeedPost | null;
  commentInput: string;
  onChangeComment: (val: string) => void;
  onAddComment: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  hasPrevPost?: boolean;
  hasNextPost?: boolean;
  onPrevPost?: () => void;
  onNextPost?: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
  onClose: () => void;
}

export function PostDetailModal({
  post,
  commentInput,
  onChangeComment,
  onAddComment,
  onToggleLike,
  hasPrevPost = false,
  hasNextPost = false,
  onPrevPost,
  onNextPost,
  onOpenProfile,
  onClose,
}: PostDetailModalProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [imageIndex, setImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [replyingTo, setReplyingTo] = useState<{ id: string; author: string } | null>(null);
  const [repliesByParentId, setRepliesByParentId] = useState<Record<string, NonNullable<FeedPost['comments']>>>({});
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: apiCommentsData, refetch: refetchComments } = useGetPostCommentsQuery(
    { postId: post?.id || '', sort: 'newest' },
    { skip: !post?.id }
  );
  const [fetchCommentReplies] = useLazyGetPostCommentsQuery();
  const [syncCommentLike] = useSyncCommentLikeMutation();
  const [syncComment] = useSyncFeedCommentMutation();

  useEffect(() => {
    if (!post) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrevPost) onPrevPost?.();
      if (e.key === 'ArrowRight' && hasNextPost) onNextPost?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasNextPost, hasPrevPost, onClose, onNextPost, onPrevPost, post]);

  if (!post) return null;

  const images = post.images || [];
  const videoMedia = post.media?.find((m) => m.kind === 'video');
  const videoSrc =
    videoMedia?.hls_url ||
    videoMedia?.cdn_url ||
    post.videoUrl ||
    images.find((u) => /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(u));
  const nextImg = () => setImageIndex((i) => (i + 1) % images.length);
  const prevImg = () => setImageIndex((i) => (i - 1 + images.length) % images.length);

  const toggleCommentLike = (cid: string) => {
    const nextLiked = !likedComments[cid];
    setLikedComments((prev) => ({ ...prev, [cid]: nextLiked }));
    void syncCommentLike({ commentId: cid, unlike: !nextLiked });
  };

  const apiComments: NonNullable<FeedPost['comments']> = Array.isArray(apiCommentsData?.comments)
    ? (apiCommentsData.comments as Array<Record<string, unknown>>).map((c) => {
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
  const apiSigs = new Set(apiComments.map((c) => `${c.author}:${c.text}`));
  const mergedComments = [
    ...apiComments,
    ...(post.comments || []).filter((c) => !apiSigs.has(`${c.author}:${c.text}`)),
  ];

  return (
    <div
      onClick={onClose}
      className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-6 md:p-10 backdrop-blur-xs"
    >
      {/* Close Button Top Right */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close post view"
        className="fixed top-4 right-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Previous Post Button (Outer Left) */}
      {hasPrevPost && onPrevPost && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPrevPost();
          }}
          aria-label="Previous post"
          className="hidden md:inline-flex fixed left-4 top-1/2 -translate-y-1/2 z-30 h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      {/* Next Post Button (Outer Right) */}
      {hasNextPost && onNextPost && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNextPost();
          }}
          aria-label="Next post"
          className="hidden md:inline-flex fixed right-4 top-1/2 -translate-y-1/2 z-30 h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      {/* Centered Instagram Split Modal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-[infliq-pop-in_0.18s_ease-out] grid h-[92vh] md:h-[86vh] max-h-[820px] w-full max-w-[1060px] grid-cols-1 md:grid-cols-[1.15fr_1fr] overflow-hidden rounded-[16px] bg-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#141226]"
      >
        {/* Left Media Stage */}
        <div className="relative flex min-h-[260px] md:min-h-0 items-center justify-center overflow-hidden bg-black">
          {images.length > 1 && imageIndex > 0 && (
            <button
              type="button"
              onClick={prevImg}
              aria-label="Previous image"
              className="absolute left-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-black shadow transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          {videoSrc ? (
            <video
              key={post.id}
              src={videoSrc}
              poster={videoMedia?.thumbnail_url || images[0] || undefined}
              controls
              autoPlay
              muted
              playsInline
              preload="metadata"
              className="h-full max-h-full w-full object-contain bg-black"
            />
          ) : images[imageIndex] ? (
            <>
              <img
                src={images[imageIndex]}
                alt=""
                onClick={() => setLightboxOpen(true)}
                className="h-full max-h-full w-full object-contain cursor-zoom-in"
              />
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Open fullscreen gallery"
                className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-black/80 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center p-8 text-center text-white/80">
              <p className="max-w-sm text-sm">{post.caption || 'Post'}</p>
            </div>
          )}

          {images.length > 1 && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === imageIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/45'
                  }`}
                />
              ))}
            </div>
          )}

          <Lightbox
            open={lightboxOpen}
            close={() => setLightboxOpen(false)}
            index={imageIndex}
            slides={images.map((src) => ({ src }))}
          />

          {images.length > 1 && imageIndex < images.length - 1 && (
            <button
              type="button"
              onClick={nextImg}
              aria-label="Next image"
              className="absolute right-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-black shadow transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Right Comments & Actions Drawer */}
        <aside className="flex min-h-0 flex-col border-l border-black/10 bg-white dark:border-white/10 dark:bg-[#141226]">
          <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5 dark:border-white/10">
            <button
              type="button"
              onClick={() => onOpenProfile?.(post.authorId || post.author, post.author)}
              className="flex min-w-0 items-center gap-3 text-left cursor-pointer transition hover:opacity-85"
            >
              <img
                src={post.avatar || defaultAvatar}
                alt={post.author}
                className="h-9 w-9 shrink-0 rounded-full object-cover bg-[#f2eefd]"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold text-black dark:text-white">
                    {post.author}
                  </span>
                  {post.verified && <VerifiedBadge size={15} />}
                </div>
                {post.location && (
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {post.location}
                  </p>
                )}
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(
                  `${window.location.origin}/feed?post=${encodeURIComponent(post.id)}`
                );
                toast.success('Post link copied');
              }}
              aria-label="Copy post link"
              title="Copy link"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <MoreHorizontal className="h-5 w-5 text-black dark:text-slate-300" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Author Caption as top comment block (Instagram style) */}
            {(post.caption || post.hashtags.length > 0) && (
              <div className="flex items-start gap-3 pb-3 border-b border-black/5 dark:border-white/10">
                <img
                  src={post.avatar || defaultAvatar}
                  alt={post.author}
                  className="h-8 w-8 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                />
                <div className="min-w-0 text-[13px] leading-relaxed text-[#222222] dark:text-slate-200">
                  <span className="mr-1.5 font-semibold text-black dark:text-white">
                    {post.author}
                  </span>
                  {post.caption}
                  {post.hashtags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {post.hashtags.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs font-medium text-[#5f03ff] dark:text-[#a78bfa]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {mergedComments.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No comments yet. Start the conversation.
              </p>
            ) : (
              mergedComments.map((c) => {
            const cLiked = !!likedComments[c.id];
            const cReplies = repliesByParentId[c.id] || [];
            const isExpanded = !!expandedReplies[c.id];
            return (
              <div key={c.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={c.avatar || defaultAvatar}
                      alt={c.author}
                      className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                    />
                    <div>
                      <p className="text-[13.5px] font-bold text-black dark:text-white">
                        {c.author}{' '}
                        <span className="ml-1 font-normal text-[#8e8e93]">{c.time}</span>
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-[#222222] dark:text-slate-300">
                        {c.text}
                      </p>
                      <div className="mt-1.5 flex items-center gap-3 text-[12px] text-[#8e8e93]">
                        <span>{c.likes + (cLiked ? 1 : 0)} Likes</span>
                        <span>{Math.max(c.replies, cReplies.length)} Replies</span>
                        {(c.replies > 0 || cReplies.length > 0) && (
                          <button
                            type="button"
                            onClick={async () => {
                              const nextOpen = !isExpanded;
                              setExpandedReplies((prev) => ({ ...prev, [c.id]: nextOpen }));
                              if (nextOpen && cReplies.length === 0) {
                                try {
                                  const res = await fetchCommentReplies({
                                    postId: post.id,
                                    parentId: c.id,
                                    sort: 'newest',
                                  }).unwrap();
                                  const mapped = (Array.isArray(res?.comments) ? res.comments : []).map(
                                    (r) => {
                                      const rec = r as Record<string, unknown>;
                                      const au = (rec.author as Record<string, unknown> | undefined) ?? {};
                                      return {
                                        id: String(rec.id || ''),
                                        author: String(au.name || au.username || 'User'),
                                        avatar: resolveMediaUrl(String(au.avatar || ''), true),
                                        time:
                                          rec.created_at || rec.createdAt
                                            ? new Date(String(rec.created_at || rec.createdAt)).toLocaleDateString()
                                            : 'Just now',
                                        text: String(rec.body || rec.text || ''),
                                        likes: Number(rec.likesCount ?? 0),
                                        replies: Number(rec.repliesCount ?? 0),
                                      };
                                    }
                                  );
                                  setRepliesByParentId((prev) => ({ ...prev, [c.id]: mapped }));
                                } catch {
                                  // ignore
                                }
                              }
                            }}
                            className="font-semibold text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
                          >
                            {isExpanded ? 'Hide replies' : 'View replies'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 pt-1 text-black dark:text-slate-300">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingTo({ id: c.id, author: c.author });
                        inputRef.current?.focus();
                      }}
                      aria-label={`Reply to ${c.author}`}
                      className="cursor-pointer transition hover:text-[#5f03ff]"
                    >
                      <FigmaIcon src={FIGMA_ICONS.reply} mode="mask" className="h-[18px] w-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCommentLike(c.id)}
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

                {isExpanded && cReplies.length > 0 && (
                  <div className="ml-12 space-y-2.5 border-l-2 border-black/10 pl-3 dark:border-white/10">
                    {cReplies.map((rep) => (
                      <div key={rep.id} className="flex items-start gap-2.5">
                        <img
                          src={rep.avatar || defaultAvatar}
                          alt={rep.author}
                          className="h-7 w-7 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                        />
                        <div>
                          <p className="text-[12.5px] font-bold text-black dark:text-white">
                            {rep.author}{' '}
                            <span className="ml-1 font-normal text-[#8e8e93]">{rep.time}</span>
                          </p>
                          <p className="text-[12.5px] text-[#222222] dark:text-slate-300">
                            {rep.text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
          )}
        </div>

        {/* Sticky Bottom Engagement + Comment Input */}
        <div className="border-t border-black/10 px-5 pt-3 pb-2 dark:border-white/10">
          <EngagementBar
            layout="horizontal"
            likes={post.likes}
            liked={post.liked}
            commentsCount={post.commentsCount}
            reposts={post.reposts}
            shares={post.shares}
            onLike={() => onToggleLike(post.id)}
            onComment={() => inputRef.current?.focus()}
          />
          <p className="mt-1.5 text-xs font-bold text-black dark:text-white">
            {post.likes.toLocaleString()} {post.likes === 1 ? 'like' : 'likes'}
          </p>
        </div>

        {replyingTo && (
          <div className="flex items-center justify-between border-t border-black/5 bg-[#f2eefd] px-6 py-2 text-xs font-medium text-[#5f03ff] dark:border-white/10 dark:bg-[#5f03ff]/20 dark:text-[#b794ff]">
            <span>Replying to @{replyingTo.author}</span>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="font-bold hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const trimmed = commentInput.trim();
            if (!trimmed) return;
            if (replyingTo) {
              const parentId = replyingTo.id;
              setRepliesByParentId((prev) => ({
                ...prev,
                [parentId]: [
                  ...(prev[parentId] || []),
                  {
                    id: `rep-${Date.now()}`,
                    author: authUser?.name || authUser?.username || 'You',
                    avatar: authUser?.avatar || defaultAvatar,
                    time: 'Just now',
                    text: trimmed,
                    likes: 0,
                    replies: 0,
                  },
                ],
              }));
              setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
              onChangeComment('');
              setReplyingTo(null);
              try {
                await syncComment({ postId: post.id, text: trimmed, parentId }).unwrap();
                void refetchComments();
              } catch {
                // ignore
              }
              return;
            }
            onAddComment(post.id);
            window.setTimeout(() => void refetchComments(), 300);
          }}
          className="flex items-center gap-3 border-t border-black/10 px-5 py-3 dark:border-white/10"
        >
          <img
            src={authUser?.avatar || defaultAvatar}
            alt=""
            className="h-8 w-8 rounded-full object-cover bg-[#f2eefd]"
          />
          <input
            ref={inputRef}
            type="text"
            value={commentInput}
            onChange={(e) => onChangeComment(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 bg-transparent text-[13px] text-black outline-none placeholder:text-[#737373] dark:text-white"
          />
          <button
            type="submit"
            disabled={!commentInput.trim()}
            className="text-xs font-bold text-[#5f03ff] transition hover:text-[#4900cc] disabled:opacity-40 dark:text-[#b794ff] cursor-pointer"
          >
            Post
          </button>
        </form>
      </aside>
      </div>
    </div>
  );
}
