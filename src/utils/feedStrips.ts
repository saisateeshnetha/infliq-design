/**
 * @module utils/feedStrips.ts
 * Where the "Popular profiles" and "Popular Videos" rows sit in the feed, and which shorts the second one shows.
 */
import type { ShortItem } from '@/types';

/** The rows come after these posts, counted from 1. */
export const STRIPS_AFTER = {
  web: { profiles: 3, videos: 4 },
  phone: { profiles: 1, videos: 3 },
};

/** Position of the post a row follows; a short feed puts it after its last post. */
export function stripIndex(after: number, postCount: number): number {
  return Math.min(after, postCount) - 1;
}

export interface PopularVideo {
  id: string;
  creator: string;
  /** Position in the Shorts list, to open the right one. */
  index: number;
  picture: string;
  /** Video file whose first frame stands in for a missing picture. */
  file?: string;
}

const PLAIN_VIDEO = /\.(mp4|webm|mov)(\?.*)?$/i;

/** Most liked first. Shorts with nothing to show in a tile are left out. */
export function popularVideos(shorts: ShortItem[], limit = 11): PopularVideo[] {
  return shorts
    .map((short, index) => ({
      likes: short.likes,
      video: {
        id: short.id,
        creator: short.creator,
        index,
        picture: short.image,
        file: [short.fallbackUrl, short.streamUrl].find((url) => url && PLAIN_VIDEO.test(url)),
      },
    }))
    .filter(({ video }) => video.picture || video.file)
    .sort((a, b) => b.likes - a.likes)
    .slice(0, limit)
    .map(({ video }) => video);
}
