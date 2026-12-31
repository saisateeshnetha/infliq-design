/**
 * @module utils/feedVideo.ts
 * Which video a feed post shows and in what frame, and which feed video is playing (one at a time, shared sound).
 */
import type { FeedPost } from '@/types';

const VIDEO_FILE = /\.(mp4|webm|mov|m3u8)(\?.*)?$/i;

export interface PostVideo {
  src: string;
  /** Plain file to use when the stream cannot play. */
  fallback?: string;
  poster?: string;
}

export function getPostVideo(post: FeedPost): PostVideo | null {
  const images = (post.images || []).filter(Boolean);
  const item = post.media?.find((m) => m.kind === 'video');
  const file = item?.cdn_url || post.videoUrl || images.find((url) => VIDEO_FILE.test(url));
  const src = item?.hls_url || file;
  if (!src) return null;
  return {
    src,
    fallback: file || undefined,
    poster: item?.thumbnail_url || images.find((url) => !VIDEO_FILE.test(url)),
  };
}

/** Instagram's feed frames: never taller than `tallest` (4:5 for a video), never wider than 1.91:1. */
export function feedFrameRatio(width: number, height: number, tallest = 4 / 5): number {
  if (!width || !height) return tallest;
  return Math.min(1.91, Math.max(tallest, width / height));
}

interface FeedPlayback {
  soundOn: boolean;
  playingId: string | null;
}

let playback: FeedPlayback = { soundOn: false, playingId: null };
let inView: string[] = [];
const listeners = new Set<() => void>();

function update(next: Partial<FeedPlayback>) {
  playback = { ...playback, ...next };
  listeners.forEach((listener) => listener());
}

export const feedPlayback = {
  get: () => playback,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** The video that came into view last plays; when it leaves, the one still in view takes over. */
  setInView(id: string, visible: boolean) {
    if (visible === inView.includes(id)) return;
    inView = visible ? [...inView, id] : inView.filter((other) => other !== id);
    update({ playingId: inView[inView.length - 1] ?? null });
  },
  setSound(soundOn: boolean) {
    update({ soundOn });
  },
};
