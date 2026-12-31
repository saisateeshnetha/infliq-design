import { beforeEach, describe, expect, it } from 'vitest';
import type { FeedPost } from '@/types';
import { feedFrameRatio, feedPlayback, getPostVideo } from '@/utils/feedVideo';

const post = (part: Partial<FeedPost>) => ({ images: [], ...part }) as FeedPost;

describe('feed videos', () => {
  beforeEach(() => ['a', 'b'].forEach((id) => feedPlayback.setInView(id, false)));

  it('keeps the shape of the video between 4:5 and 1.91:1', () => {
    expect(feedFrameRatio(1080, 1920)).toBe(0.8);
    expect(feedFrameRatio(1080, 1080)).toBe(1);
    expect(feedFrameRatio(1920, 1080)).toBeCloseTo(1.78, 2);
    expect(feedFrameRatio(3000, 1000)).toBe(1.91);
    expect(feedFrameRatio(0, 0)).toBe(0.8);
    expect(feedFrameRatio(1080, 1920, 0.9)).toBe(0.9);
    expect(feedFrameRatio(1920, 1080, 0.9)).toBeCloseTo(1.78, 2);
  });

  it('finds the video of a post, with its plain file as fallback', () => {
    expect(getPostVideo(post({ images: ['a.jpg'] }))).toBeNull();
    expect(
      getPostVideo(post({ media: [{ kind: 'video', hls_url: 'v.m3u8', cdn_url: 'v.mp4', thumbnail_url: 't.jpg' }] }))
    ).toEqual({ src: 'v.m3u8', fallback: 'v.mp4', poster: 't.jpg' });
    expect(getPostVideo(post({ images: ['v.mp4?x=1', 'p.jpg'] }))).toEqual({
      src: 'v.mp4?x=1',
      fallback: 'v.mp4?x=1',
      poster: 'p.jpg',
    });
  });

  it('plays one video at a time and hands over when it leaves the screen', () => {
    feedPlayback.setInView('a', true);
    feedPlayback.setInView('b', true);
    expect(feedPlayback.get().playingId).toBe('b');
    feedPlayback.setInView('b', false);
    expect(feedPlayback.get().playingId).toBe('a');
    feedPlayback.setInView('a', false);
    expect(feedPlayback.get().playingId).toBeNull();
  });
});
