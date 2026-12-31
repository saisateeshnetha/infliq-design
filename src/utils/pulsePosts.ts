/**
 * @module utils/pulsePosts.ts
 * Which posts sit on the Global Pulse map, and the still picture of each.
 */
import type { ApiRecord } from '@/utils/apiShapes';

/** Still picture for a photo or video attached to a post. */
export function mediaPicture(item: ApiRecord | undefined): string {
  if (!item) return '';
  const url = String(item.cdn_url || item.cdnUrl || item.url || '');
  const thumbnail = String(item.thumbnail_url || item.thumbnailUrl || '');
  const isVideo =
    String(item.media_type || item.kind || item.type || '').toLowerCase() === 'video' ||
    /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(url);
  return isVideo ? thumbnail : url || thumbnail;
}

/** The first item's picture, or nothing for a post without media. */
export function postPicture(post: ApiRecord): string {
  return Array.isArray(post.media) ? mediaPicture(post.media[0] as ApiRecord | undefined) : '';
}

/**
 * With no Global Pulse posts and no events, Explore posts with a picture stand in, so the map is not empty.
 * Anonymous ghost notes stay out.
 */
export function pulseMapPosts(pulse: ApiRecord[], explore: ApiRecord[], eventCount: number) {
  if (pulse.length > 0 || eventCount > 0) return { posts: pulse, standIn: false };
  return { posts: explore.filter((p) => p.type !== 'ghost_note' && !p.isAnonymous && postPicture(p)), standIn: true };
}
