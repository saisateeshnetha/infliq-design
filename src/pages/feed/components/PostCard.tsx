/**
 * @module pages/feed/components/PostCard.tsx
 * One post in the feed: author, media, reactions, comments and owner menu.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { MoreVertical, Heart, MapPin, BarChart3, Plus, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { editCaptionSchema, validateWithSchema } from '@/schemas/validationSchemas';
import {
  useDeleteCommentMutation,
  useDeleteFeedPostMutation,
  useGetPostCommentsQuery,
  useLazyGetPostCommentsQuery,
  useSubmitContentReportMutation,
  useSyncCommentLikeMutation,
  useSyncFeedCommentMutation,
  useSyncToggleSaveVideoMutation,
  useUpdateFeedPostMutation,
} from '@/services/api';
import { useEngagementControls } from '@/hooks/useEngagementControls';
import { captionWithoutTags, runAction, runOrUndo, loadErrorText } from '@/utils/apiShapes';
import { commentLike, mapApiComments } from '@/utils/comments';
import { useFollow } from '@/hooks/useFollow';
import { useIsSmallPhone } from '@/hooks/useIsPhone';
import { useRepost } from '@/hooks/useRepost';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PostMusic } from '@/components/common/PostMusic';
import {
  PostLikesModal,
  PostViewStats,
  ReactionPicker,
  type Reaction,
} from './PostExtras';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { removePostById } from '@/store/slices/feedSlice';
import type { FeedPost } from '@/types';
import { EngagementBar } from '@/components/engagement/EngagementBar';
import { EngagementControlItems } from '@/components/engagement/EngagementControlItems';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { getPostVideo } from '@/utils/feedVideo';
import { FeedVideo } from './FeedVideo';
import { PostMediaGrid } from './PostMedia';

export function PostCard({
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
  const isPhone = useIsSmallPhone();
  const { isFollowing, isFollowPending, setFollowing } = useFollow();
  const authUser = useAppSelector((s) => s.auth.user);
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const savedPost = savedOverride ?? Boolean(post.saved);
  const [menuOpen, setMenuOpen] = useState(false);
  const [doubleTapHeart, setDoubleTapHeart] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);
  const [localCaption, setLocalCaption] = useState<string | null>(null);
  const { controls, toggle: toggleControl } = useEngagementControls(post);
  const commentsOff = controls.commentsDisabled;
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [inlineComment, setInlineComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<{ id: string; author: string } | null>(null);
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [repliesByParentId, setRepliesByParentId] = useState<
    Record<string, NonNullable<FeedPost['comments']>>
  >({});
  const { data: postCommentsData, error: commentsError } = useGetPostCommentsQuery(
    { postId: post.id, sort: 'newest' },
    { skip: !commentsOpen }
  );
  const [fetchReplies] = useLazyGetPostCommentsQuery();
  const [toggleSavePost] = useSyncToggleSaveVideoMutation();
  const [syncComment, { isLoading: isSendingComment }] = useSyncFeedCommentMutation();
  const [syncCommentLike] = useSyncCommentLikeMutation();
  const [deleteComment, { isLoading: isDeletingComment }] = useDeleteCommentMutation();
  const { reposted, reposts, toggleRepost } = useRepost(post);
  const [updatePost] = useUpdateFeedPostMutation();
  const [deletePost, { isLoading: isDeletingPost }] = useDeleteFeedPostMutation();
  /** What the open "Are you sure?" question is about: this post, or one of its comments. */
  const [confirming, setConfirming] = useState<'post' | { commentId: string } | null>(null);
  const [reportPost] = useSubmitContentReportMutation();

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

  const savePost = (next: boolean) => {
    setSavedOverride(next);
    void runOrUndo(
      toggleSavePost({ videoId: post.id, unsave: !next }),
      () => setSavedOverride(!next),
      'Could not update saved posts',
      next ? 'Post saved' : 'Removed from saved'
    );
  };

  const loadReplies = async (parentId: string) => {
    try {
      const res = await fetchReplies({ postId: post.id, parentId, sort: 'newest' }).unwrap();
      setRepliesByParentId((prev) => ({ ...prev, [parentId]: mapApiComments(res?.comments) }));
    } catch {
      // The replies stay closed or as they were.
    }
  };

  const toggleReplies = (parentId: string) => {
    const nextOpen = !expandedReplies[parentId];
    setExpandedReplies((prev) => ({ ...prev, [parentId]: nextOpen }));
    if (nextOpen && !repliesByParentId[parentId]) void loadReplies(parentId);
  };

  const sendComment = async () => {
    const text = inlineComment.trim();
    if (!text || isSendingComment) return;
    const parentId = replyingTo?.id;
    const ok = await runAction(
      syncComment({ postId: post.id, text, parentId }),
      '',
      'Could not post your comment'
    );
    if (!ok) return;
    setInlineComment('');
    setReplyingTo(null);
    if (parentId) {
      setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
      void loadReplies(parentId);
    }
  };

  const confirmDelete = async () => {
    if (confirming === 'post') {
      const ok = await runAction(deletePost({ postId: post.id }), 'Post deleted', 'Could not delete this post');
      if (ok) dispatch(removePostById(post.id));
    } else if (confirming) {
      await runAction(
        deleteComment({ commentId: confirming.commentId }),
        'Comment deleted',
        'Could not delete your comment'
      );
    }
    setConfirming(null);
  };

  const apiComments: FeedPost['comments'] = mapApiComments(postCommentsData?.comments);
  const apiCommentSigs = new Set(apiComments.map((c) => `${c.author}:${c.text}`));
  const displayedComments = [
    ...apiComments,
    ...(post.comments || []).filter((c) => !apiCommentSigs.has(`${c.author}:${c.text}`)),
  ];

  const isOwnPost =
    Boolean(authUser?.id && post.authorId === authUser.id) ||
    post.author === authUser?.name ||
    post.author === authUser?.username;
  const displayedCaption = localCaption ?? post.caption;

  const authorId = post.authorId ?? '';
  const canFollow = Boolean(authorId) && !isOwnPost && !isFollowing(authorId);

  /** Opens under the post header on the web and above the action row on a phone. */
  const menu = menuOpen && (
    <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 max-sm:bottom-[44px] sm:top-[52px] z-20 w-52 rounded-[14px] border border-black/10 bg-white p-1.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#111827]">
      <button
        type="button"
        onClick={() => {
          savePost(!savedPost);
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
      {(isOwnPost || !controls.hideLikeCount) && (
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            setLikesOpen(true);
          }}
          className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
        >
          View likes
        </button>
      )}
      <ReactionPicker postId={post.id} current={reaction} onChange={setReaction} />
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
          <EngagementControlItems
            controls={controls}
            onToggle={(key) => {
              setMenuOpen(false);
              void toggleControl(key);
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
          />
          <button
            type="button"
            onClick={async () => {
              setMenuOpen(false);
              const ok = await runAction(
                updatePost({ postId: post.id, isArchived: true }),
                'Post archived',
                'Could not archive this post'
              );
              if (ok) dispatch(removePostById(post.id));
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
          >
            Archive post
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setConfirming('post');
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
          onClick={() => {
            setMenuOpen(false);
            void runAction(
              reportPost({
                targetType: 'post',
                targetId: post.id,
                reason: 'User reported post from feed',
              }),
              'Post reported',
              'Could not report this post'
            );
          }}
          className="w-full rounded-lg px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
        >
          Report post
        </button>
      )}
    </div>
  );

  const video = getPostVideo(post);
  const openAuthor = () => {
    if (post.authorId) onOpenProfile?.(post.authorId, post.author);
  };
  const likeByDoubleTap = () => {
    if (!post.liked) onToggleLike(post.id);
    setDoubleTapHeart(true);
    window.setTimeout(() => setDoubleTapHeart(false), 700);
  };

  const optionsLook = video
    ? 'h-9 min-w-9 px-2 text-white hover:bg-white/15'
    : savedPost
      ? 'h-[47px] px-3.5 bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]'
      : 'h-[47px] w-[47px] px-3.5 bg-[#f2f2f2] text-black hover:bg-black/10 dark:bg-[#1e293b] dark:text-[#f8fafc]';

  /** Above photos and text; on top of the picture for a video. */
  const authorRow = (
    <div
      className={
        video
          ? 'absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-linear-to-b from-black/60 to-transparent px-4 pt-3 pb-8 text-white sm:rounded-t-[8px] sm:px-3'
          : 'mb-[17px] flex items-center justify-between gap-3 sm:mb-4'
      }
    >
      <div className="flex min-w-0 items-center gap-[9px]">
        <button type="button" onClick={openAuthor} aria-label={`Open ${post.author}'s profile`} className="shrink-0 cursor-pointer hover:opacity-80">
          <img
            src={post.avatar || defaultAvatar}
            alt=""
            onError={(e) => {
              e.currentTarget.src = defaultAvatar;
            }}
            className={`h-10 w-10 rounded-full object-cover bg-[#f2eefd] dark:bg-[#1e293b] ${video ? '' : 'sm:h-[50px] sm:w-[50px]'}`}
          />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openAuthor}
              className={`truncate text-[13px] font-black cursor-pointer hover:opacity-80 ${video ? 'text-white' : 'text-black dark:text-[#f8fafc]'}`}
            >
              {post.author}
            </button>
            {post.verified && (
              <VerifiedBadge size={video ? 14 : 17} className={video ? '' : 'sm:ml-2.5 sm:h-[19px] sm:w-[19px]'} />
            )}
            {video && <span className="shrink-0 text-[12.5px] whitespace-nowrap">• {post.timeAgo}</span>}
          </div>
          {post.audio &&
            (video ? (
              <p className="truncate text-[12px] leading-[16px]">
                {[post.audio.title, post.audio.artist].filter(Boolean).join(' • ')}
              </p>
            ) : (
              <PostMusic audio={post.audio} line />
            ))}
          {post.location && (
            <p className={`mt-0.5 flex items-center gap-1 text-[11.5px] ${video ? '' : 'text-[#737373] dark:text-slate-400'}`}>
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate max-w-[180px]">{post.location}</span>
            </p>
          )}
        </div>
      </div>
      {isPhone ? (
        canFollow && (
          <button
            type="button"
            disabled={isFollowPending(authorId)}
            onClick={() => setFollowing(authorId, true)}
            className="-mr-1 mb-1.5 inline-flex h-[27px] w-[73px] shrink-0 items-center justify-center gap-0.5 rounded-full bg-[#5f03ff] text-[12px] font-bold text-white disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} /> Follow
          </button>
        )
      ) : (
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Post options"
          className={`inline-flex items-center justify-center gap-1 rounded-full text-xs font-semibold transition cursor-pointer ${optionsLook}`}
        >
          <MoreVertical className="h-[18px] w-[18px] shrink-0" strokeWidth={2.75} />
          {savedPost && <span>Saved</span>}
        </button>
        {menu}
      </div>
      )}
    </div>
  );

  const heart = doubleTapHeart && (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <FigmaIcon
        src={FIGMA_ICONS.fingerLoveActive}
        mode="mask"
        className="h-20 w-16 text-[#ff049f] drop-shadow-[0_8px_24px_rgba(255,4,159,0.55)] animate-[infliq-pop-in_0.22s_ease-out]"
      />
    </div>
  );

  return (
    <article className="-mx-3 bg-white max-sm:flex max-sm:flex-col px-6 dark:bg-[#0b0f1a] sm:mx-0 sm:rounded-[25px] sm:shadow-[0_0_4px_rgba(0,0,0,0.15)] sm:px-[18px] sm:pt-[13px] sm:pb-[23px] sm:dark:bg-[#111827] dark:shadow-none">
      {video ? (
        <div className="relative -mx-6 mb-[11px] sm:mx-auto sm:mb-4 sm:w-[min(100%,468px)]">
          <FeedVideo video={video} audio={post.audio} onDoubleTapLike={likeByDoubleTap} />
          {authorRow}
          {heart}
        </div>
      ) : (
        <>
          {authorRow}
          <div className="relative">
            <PostMediaGrid post={post} onOpenPostModal={onOpenPostModal} onDoubleTapLike={likeByDoubleTap} />
            {heart}
          </div>
        </>
      )}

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
            if (await runAction(updatePost({ postId: post.id, caption: trimmed }), 'Post updated', 'Could not update the post')) {
              setLocalCaption(trimmed);
              setEditing(false);
            }
          }}
          className="mb-2 flex items-center gap-2 max-sm:order-2 max-sm:mt-3"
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
        <p className="text-[16px] leading-[21px] max-sm:order-2 max-sm:mt-3 wrap-anywhere whitespace-pre-line text-black dark:text-[#f8fafc]">
          {captionWithoutTags(displayedCaption, post.hashtags)}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 max-sm:order-2">
        {post.hashtags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onSelectHashtag?.(tag)}
            className="text-[16px] leading-[21px] font-medium text-[#5f03ff] hover:underline dark:text-[#a78bfa] cursor-pointer"
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="relative -mx-6 mt-4 border-t border-[#e2e2e2] px-6 pt-3 max-sm:order-1 max-sm:mt-0 max-sm:border-0 max-sm:pt-0 sm:-mx-[18px] sm:px-[18px] dark:border-white/5">
        <EngagementBar
          likes={post.likes}
          hideLikes={controls.hideLikeCount}
          hideShares={controls.hideShareCount}
          hideComments={commentsOff}
          liked={post.liked}
          commentsCount={post.commentsCount}
          reposts={reposts}
          reposted={reposted}
          shares={post.shares}
          onLike={() => onToggleLike(post.id)}
          onComment={() => {
            if (commentsOff) {
              toast('Commenting is turned off for this post');
              return;
            }
            setCommentsOpen((o) => !o);
          }}
          onRepost={toggleRepost}
          onShare={() => onSharePost?.(post)}
          onMore={isPhone ? () => setMenuOpen((o) => !o) : undefined}
        />
        {isPhone && <div className="absolute top-3 right-5">{menu}</div>}
      </div>

      {commentsOpen && !commentsOff && (
        <div className="mt-3 space-y-2.5 border-t border-black/5 pt-3 dark:border-white/10">
          {commentsError && displayedComments.length === 0 && (
            <p className="text-center text-xs text-[#737373] dark:text-slate-400">{loadErrorText(commentsError)}</p>
          )}
          {displayedComments.slice(0, 6).map((c) => {
            const { liked: cLiked, likes: cLikes } = commentLike(c, likedComments);
            const cReplies = repliesByParentId[c.id] || [];
            const isExpanded = !!expandedReplies[c.id];
            return (
              <div key={c.id} className="space-y-1.5">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <img
                      src={c.avatar || defaultAvatar}
                      alt={c.author}
                      className="h-6 w-6 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                    />
                    <div className="min-w-0">
                      <p className="wrap-anywhere text-[#222] dark:text-slate-200">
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
                            onClick={() => setConfirming({ commentId: c.id })}
                            className="font-semibold text-rose-500 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                        {(c.replies > 0 || cReplies.length > 0) && (
                          <button
                            type="button"
                            onClick={() => toggleReplies(c.id)}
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
                    onClick={() => toggleCommentLike(c)}
                    aria-label="Like comment"
                    className="flex shrink-0 items-center gap-1 text-[11px] text-[#777] hover:text-rose-500 cursor-pointer"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${cLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                    />
                    {cLikes > 0 && <span>{cLikes}</span>}
                  </button>
                </div>

                {isExpanded && cReplies.length > 0 && (
                  <div className="ml-8 space-y-1.5 border-l border-black/10 pl-3 dark:border-white/15">
                    {cReplies.map((r) => {
                      const { liked: rLiked, likes: rLikes } = commentLike(r, likedComments);
                      return (
                        <div key={r.id} className="flex items-start justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-start gap-2">
                            <img
                              src={r.avatar || defaultAvatar}
                              alt={r.author}
                              className="h-5 w-5 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                            />
                            <div className="min-w-0">
                              <p className="wrap-anywhere text-[#222] dark:text-slate-200">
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
                            onClick={() => toggleCommentLike(r)}
                            aria-label="Like reply"
                            className="flex shrink-0 items-center gap-1 text-[11px] text-[#777] hover:text-rose-500 cursor-pointer"
                          >
                            <Heart
                              className={`h-3 w-3 ${rLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                            />
                            {rLikes > 0 && <span>{rLikes}</span>}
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
            onSubmit={(e) => {
              e.preventDefault();
              void sendComment();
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
              disabled={isSendingComment || !inlineComment.trim()}
              className="rounded-full bg-[#5f03ff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4900cc] disabled:opacity-50 cursor-pointer"
            >
              {isSendingComment ? 'Sending…' : 'Send'}
            </button>
          </form>
        </div>
      )}
      <ConfirmDialog
        open={confirming !== null}
        title={confirming === 'post' ? 'Delete this post?' : 'Delete this comment?'}
        description="Are you sure? This can't be undone."
        confirmLabel="Delete"
        loading={isDeletingPost || isDeletingComment}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setConfirming(null)}
      />
      {likesOpen && (
        <PostLikesModal
          postId={post.id}
          onClose={() => setLikesOpen(false)}
          onOpenProfile={onOpenProfile}
        />
      )}
      {insightsOpen && (
        <div
          onClick={() => setInsightsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.18s_ease-out] w-full max-w-[420px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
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

            <PostViewStats postId={post.id} />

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
