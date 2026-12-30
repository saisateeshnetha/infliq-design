/**
 * @module utils/comments.ts
 * Turns comments from the API into the shape the comment lists show.
 */
import type { FeedPost } from '@/types';
import { formatTimeAgo, type ApiRecord } from './apiShapes';
import { resolveMediaUrl } from './mediaUrl';

type Comment = NonNullable<FeedPost['comments']>[number];

/** `rawAvatar` keeps the avatar exactly as sent, for lists that draw their own fallback. */
export function mapApiComments(comments: unknown, { rawAvatar = false } = {}): Comment[] {
  if (!Array.isArray(comments)) return [];
  return (comments as ApiRecord[]).map((c) => {
    const author = (c.author as ApiRecord | undefined) ?? {};
    const avatar = String(author.avatar || '');
    const createdAt = c.created_at || c.createdAt;
    return {
      id: String(c.id || ''),
      author: String(author.name || author.username || 'User'),
      avatar: rawAvatar ? avatar : resolveMediaUrl(avatar, true),
      time: createdAt ? formatTimeAgo(createdAt) : 'Just now',
      text: String(c.body || c.text || ''),
      likes: Number(c.likesCount ?? c.likes_count ?? 0),
      liked: Boolean(c.isLiked ?? c.is_liked),
      replies: Number(c.repliesCount ?? 0),
    };
  });
}

/** The heart and count to show: what the server said, plus a like tapped since then. */
export function commentLike(comment: Comment, taps: Record<string, boolean>) {
  const saved = Boolean(comment.liked);
  const liked = taps[comment.id] ?? saved;
  return { liked, likes: comment.likes + Number(liked) - Number(saved) };
}
