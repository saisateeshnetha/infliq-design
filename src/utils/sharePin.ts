/**
 * @module utils/sharePin.ts
 * Turns a feed post into what the share window shows.
 */
import type { FeedPost, VerifiedPin } from '@/types';

export function toSharePin(post: FeedPost): VerifiedPin {
  return {
    id: post.id,
    author: post.author,
    avatar: post.avatar,
    image: post.images[0] || post.avatar,
    caption: post.caption,
    hashtags: post.hashtags,
    location: post.location,
    x: '50%',
    y: '50%',
  } as VerifiedPin;
}
