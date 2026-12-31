/**
 * @module pages/feed/components/PostDetailModal.tsx
 * Feed, stories, and buzz view component (PostDetailModal).
 */
import { captionWithoutTags, runOrUndo, runAction, loadErrorText } from '@/utils/apiShapes';
import { commentLike, mapApiComments } from '@/utils/comments';
import { useRepost } from '@/hooks/useRepost';
import { PostMusic } from '@/components/common/PostMusic';
import { useEffect, useRef, useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import toast from 'react-hot-toast';
import { X, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, MoreHorizontal, Maximize2 } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import {
  useGetPostCommentsQuery,
  useLazyGetPostCommentsQuery,
  useSyncCommentLikeMutation,
  useSyncFeedCommentMutation,
} from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import type { FeedPost } from '@/types';
import { EngagementBar } from '@/components/engagement/EngagementBar';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { TaggedPeople } from '@/pages/feed/components/TaggedPeople';

interface PostDetailModalProps {
  post: FeedPost | null;
  commentInput: string;
  onChangeComment: (val: string) => void;
  onSharePost: (post: FeedPost) => void;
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
  onSharePost,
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

  const { data: apiCommentsData, error: commentsError } = useGetPostCommentsQuery(
    { postId: post?.id || '', sort: 'newest' },
    { skip: !post?.id }
  );
  const [fetchCommentReplies] = useLazyGetPostCommentsQuery();
  const [syncCommentLike] = useSyncCommentLikeMutation();
  const [syncComment, { isLoading: isSending }] = useSyncFeedCommentMutation();
  const { reposted, reposts, toggleRepost } = useRepost(post);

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
  const hasPrevImage = !videoSrc && imageIndex > 0;
  const hasNextImage = !videoSrc && imageIndex < images.length - 1;
  const nextImg = () => setImageIndex((i) => (i + 1) % images.length);
  const prevImg = () => setImageIndex((i) => (i - 1 + images.length) % images.length);

  const toggleCommentLike = (comment: FeedPost['comments'][number]) => {
    const cid = comment.id;
    const nextLiked = !commentLike(comment, likedComments).liked;
    setLikedComments((prev) => ({ ...prev, [cid]: nextLiked }));
    void runOrUndo(
      syncCommentLike({ commentId: cid, unlike: !nextLiked }),
      () => setLikedComments((prev) => ({ ...prev, [cid]: !nextLiked })),
      'Could not update your like'
    );
  };

  const loadReplies = async (parentId: string) => {
    try {
      const res = await fetchCommentReplies({ postId: post.id, parentId, sort: 'newest' }).unwrap();
      setRepliesByParentId((prev) => ({ ...prev, [parentId]: mapApiComments(res?.comments) }));
    } catch {
      // The replies stay closed or as they were.
    }
  };

  const sendComment = async () => {
    const text = commentInput.trim();
    if (!text || isSending) return;
    const parentId = replyingTo?.id;
    const ok = await runAction(
      syncComment({ postId: post.id, text, parentId }),
      '',
      'Could not post your comment'
    );
    if (!ok) return;
    onChangeComment('');
    setReplyingTo(null);
    if (parentId) {
      setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
      void loadReplies(parentId);
    }
  };

  const apiComments: NonNullable<FeedPost['comments']> = mapApiComments(apiCommentsData?.comments);
  const apiSigs = new Set(apiComments.map((c) => `${c.author}:${c.text}`));
  const mergedComments = [
    ...apiComments,
    ...(post.comments || []).filter((c) => !apiSigs.has(`${c.author}:${c.text}`)),
  ];

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      data-full-page
      aria-label="Post"
      className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-6 md:p-0 backdrop-blur-xs"
    >
      {/* Close Button Top Right */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close post view"
        className="fixed top-4 right-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition max-md:hover:bg-black/80 md:top-6 md:right-auto md:left-[22px] md:h-[43px] md:w-[43px] md:bg-white md:text-black md:shadow-sm md:dark:bg-[#111827] md:dark:text-white cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Previous Post Button (Outer Left) */}
      {(hasPrevImage || (hasPrevPost && onPrevPost)) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (hasPrevImage) prevImg();
            else onPrevPost?.();
          }}
          aria-label={hasPrevImage ? 'Previous image' : 'Previous post'}
          className="hidden md:inline-flex fixed left-[22px] top-1/2 -translate-y-1/2 z-30 h-[55px] w-[56px] items-center justify-center rounded-[10px] border border-[#e5e5e5] bg-white text-black shadow-[0_4px_4px_rgba(0,0,0,0.08)] dark:border-white/10 transition hover:scale-105 dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}

      {/* Next Post Button (Outer Right) */}
      {(hasNextImage || (hasNextPost && onNextPost)) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (hasNextImage) nextImg();
            else onNextPost?.();
          }}
          aria-label={hasNextImage ? 'Next image' : 'Next post'}
          className="hidden md:inline-flex fixed right-[calc(clamp(340px,31.54vw,545px)+27px)] top-1/2 -translate-y-1/2 z-30 h-[55px] w-[56px] items-center justify-center rounded-[10px] border border-[#e5e5e5] bg-white text-black shadow-[0_4px_4px_rgba(0,0,0,0.08)] dark:border-white/10 transition hover:scale-105 dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      )}

      {/* Centered Instagram Split Modal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-[infliq-pop-in_0.18s_ease-out] grid h-[92vh] w-full grid-cols-1 overflow-hidden rounded-[16px] bg-white shadow-2xl max-md:grid-rows-[minmax(200px,38%)_minmax(0,1fr)] md:h-dvh md:grid-cols-[1fr_clamp(340px,31.54vw,545px)] md:rounded-none md:bg-[#f7f7f7] dark:bg-[#0b0f1a]"
      >
        {/* Left Media Stage */}
        <div className="relative flex min-h-0 items-center justify-center overflow-hidden bg-black md:bg-transparent md:px-5 md:py-[72px] lg:px-[104px]">
          {images.length > 1 && imageIndex > 0 && (
            <button
              type="button"
              onClick={prevImg}
              aria-label="Previous image"
              className="absolute left-3 z-10 inline-flex md:hidden h-8 w-8 items-center justify-center rounded-full bg-white/85 text-black shadow transition hover:bg-white cursor-pointer"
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
              className="h-full max-h-full w-full object-contain bg-black md:h-auto md:w-auto md:max-w-full md:rounded-[24px] md:border-8 md:border-white md:shadow-[0_3px_6px_rgba(0,0,0,0.25)] md:dark:border-[#1e293b]"
            />
          ) : images[imageIndex] ? (
            <>
              <img
                src={images[imageIndex]}
                alt=""
                onClick={() => setLightboxOpen(true)}
                className="h-full max-h-full w-full object-contain cursor-zoom-in md:h-auto md:w-auto lg:min-h-[45%] md:max-w-full md:rounded-[24px] md:border-8 md:border-white md:shadow-[0_3px_6px_rgba(0,0,0,0.25)] md:dark:border-[#1e293b]"
              />
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Open fullscreen gallery"
                className="absolute right-3 bottom-3 inline-flex md:hidden h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-black/80 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center p-8 text-center text-white/80 md:text-black md:dark:text-white">
              <p className="max-w-sm text-sm">{post.caption || 'Post'}</p>
            </div>
          )}

          {images.length > 1 && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex md:hidden items-center gap-1.5">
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
            carousel={{ finite: true }}
            render={images.length > 1 ? undefined : { buttonPrev: () => null, buttonNext: () => null }}
          />

          {images.length > 1 && imageIndex < images.length - 1 && (
            <button
              type="button"
              onClick={nextImg}
              aria-label="Next image"
              className="absolute right-3 z-10 inline-flex md:hidden h-8 w-8 items-center justify-center rounded-full bg-white/85 text-black shadow transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Right Comments & Actions Drawer */}
        <aside className="flex min-h-0 flex-col border-l border-black/10 bg-white dark:border-white/10 dark:bg-[#111827]">
          <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5 md:border-0 md:pt-[21px] md:pr-[19px] md:pb-0 dark:border-white/10">
            <button
              type="button"
              onClick={() => post.authorId && onOpenProfile?.(post.authorId, post.author)}
              className="flex min-w-0 items-center gap-3 md:gap-2.5 text-left cursor-pointer transition hover:opacity-85"
            >
              <img
                src={post.avatar || defaultAvatar}
                alt={post.author}
                className="h-9 w-9 md:h-[47px] md:w-[47px] shrink-0 rounded-full object-cover bg-[#f2eefd]"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold md:text-[18px] md:font-bold text-black dark:text-white">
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

          {(post.caption || post.audio || post.hasTaggedPeople || post.hashtags.length > 0) && (
            <div className="max-h-[26dvh] shrink-0 overflow-y-auto px-5 pt-3 md:pt-1.5 md:pr-[21px] wrap-anywhere text-[13px] leading-[17px] md:text-[16px] md:leading-[21px] text-black dark:text-slate-200">
              <p className="whitespace-pre-line">{captionWithoutTags(post.caption, post.hashtags)}</p>
              {post.hasTaggedPeople && <TaggedPeople postId={post.id} onOpenProfile={onOpenProfile} />}
              {post.audio && (
                <div className="mt-2">
                  <PostMusic audio={post.audio} />
                </div>
              )}
              {post.hashtags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 md:mt-2.5 md:gap-x-[23px]">
                  {post.hashtags.map((tag) => (
                    <span key={tag} className="font-medium text-[#5f03ff] dark:text-[#a78bfa]">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

        {/* Reactions, above the comments */}
        <div className="mx-5 shrink-0 border-b border-dashed border-black/15 pt-3 pb-4 md:pt-[22px] md:pb-[26px] dark:border-white/15">
          <EngagementBar
            layout="horizontal"
            iconsOnly
            likes={post.likes}
            liked={post.liked}
            commentsCount={Math.max(post.commentsCount, mergedComments.length)}
            reposts={reposts}
            reposted={reposted}
            shares={post.shares}
            hideLikes={post.hideLikeCount}
            hideShares={post.hideShareCount}
            hideComments={post.commentsDisabled}
            onLike={() => onToggleLike(post.id)}
            onComment={() => inputRef.current?.focus()}
            onRepost={toggleRepost}
            onShare={() => onSharePost(post)}
          />
        </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 md:space-y-[40.5px] md:pt-[30px] md:pr-6">
            {mergedComments.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                {loadErrorText(commentsError) || 'No comments yet. Start the conversation.'}
              </p>
            ) : (
              mergedComments.map((c) => {
            const { liked: cLiked, likes: cLikes } = commentLike(c, likedComments);
            const cReplies = repliesByParentId[c.id] || [];
            const isExpanded = !!expandedReplies[c.id];
            const replyCount = Math.max(c.replies, cReplies.length);
            return (
              <div key={c.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3 md:gap-2">
                    <img
                      src={c.avatar || defaultAvatar}
                      alt={c.author}
                      className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd] md:h-[47px] md:w-[47px]"
                    />
                    <div className="min-w-0 md:pt-0.5">
                      <p className="text-[13.5px] font-bold md:text-[15px] md:leading-[21px] text-black dark:text-white">
                        {c.author}{' '}
                        <span className="ml-1 text-[13px] font-normal text-[#8e8e93] italic">{c.time}</span>
                      </p>
                      <p className="mt-0.5 wrap-anywhere text-[13.5px] md:mt-0 md:text-[14px] md:leading-[21px] text-[#222222] dark:text-slate-300">
                        {c.text}
                      </p>
                      <div className="mt-1.5 flex items-center gap-3 text-[12px] md:mt-0 md:gap-6 md:text-[14px] md:leading-[21px] text-[#8e8e93]">
                        <span>{cLikes} {cLikes === 1 ? 'Like' : 'Likes'}</span>
                        {replyCount === 0 ? (
                          <span>0 Replies</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedReplies((prev) => ({ ...prev, [c.id]: !isExpanded }));
                              if (!isExpanded && cReplies.length === 0) void loadReplies(c.id);
                            }}
                            aria-expanded={isExpanded}
                            className="hover:text-[#5f03ff] dark:hover:text-[#b794ff] cursor-pointer"
                          >
                            {replyCount} {replyCount === 1 ? 'Reply' : 'Replies'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 md:gap-[30px] md:pt-2.5 text-black dark:text-slate-300">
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
                      onClick={() => toggleCommentLike(c)}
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
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-bold text-black dark:text-white">
                            {rep.author}{' '}
                            <span className="ml-1 font-normal text-[#8e8e93]">{rep.time}</span>
                          </p>
                          <p className="wrap-anywhere text-[12.5px] text-[#222222] dark:text-slate-300">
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

        {post.commentsDisabled ? (
          <p className="border-t border-black/10 px-5 py-4 text-center text-[13px] text-[#737373] dark:border-white/10 dark:text-slate-400">
            Comments are turned off for this post
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendComment();
            }}
            className="flex items-center gap-3 border-t border-black/10 px-5 py-3 md:gap-[17px] md:pt-[21px] md:pr-[25px] md:pb-[22px] dark:border-white/10"
          >
            <img
              src={authUser?.avatar || defaultAvatar}
              alt=""
              className="h-8 w-8 rounded-full object-cover bg-[#f2eefd] md:h-[51px] md:w-[51px]"
            />
            <input
              ref={inputRef}
              type="text"
              value={commentInput}
              onChange={(e) => onChangeComment(e.target.value)}
              placeholder="Type Comment"
              className="min-w-0 flex-1 bg-transparent text-[14px] max-md:text-[16px] text-black outline-none placeholder:text-[#737373] dark:text-white"
            />
            <button
              type="submit"
              disabled={isSending || !commentInput.trim()}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-[#5f03ff] px-4 text-[14px] md:h-[42px] md:gap-1.5 md:pr-[18px] md:pl-3.5 md:text-[16px] font-medium text-white transition hover:bg-[#4900cc] disabled:opacity-50 cursor-pointer"
            >
              <FigmaIcon src={FIGMA_ICONS.sendOutline} mode="mask" className="h-4 w-4 text-white" />
              {isSending ? 'Sending…' : 'Send'}
            </button>
          </form>
        )}
      </aside>
      </div>
    </div>
  );
}
