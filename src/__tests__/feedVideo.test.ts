import { beforeEach, describe, expect, it } from 'vitest';
import type { FeedPost } from '@/types';
import { feedPlayback, getPostVideo } from '@/utils/feedVideo';

const post = (part: Partial<FeedPost>) => ({ images: [], ...part }) as FeedPost;

describe('feed videos', () => {
  beforeEach(() => ['a', 'b'].forEach((id) => feedPlayback.setInView(id, false)));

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
