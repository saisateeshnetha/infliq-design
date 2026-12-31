import { describe, expect, it } from 'vitest';
import { mediaPicture, pulseMapPosts } from '@/utils/pulsePosts';

const photo = { id: 'a', type: 'post', media: [{ cdn_url: 'a.jpg' }] };
const video = { id: 'b', type: 'short', media: [{ kind: 'video', cdn_url: 'b.mp4', thumbnail_url: 'b.jpg' }] };

describe('Global Pulse map', () => {
  it('shows its own posts when there are any', () => {
    expect(pulseMapPosts([photo], [video], 0)).toEqual({ posts: [photo], standIn: false });
  });

  it('shows Explore posts with a picture while it has no posts and no events', () => {
    const noPicture = { id: 'c', type: 'post', media: [] };
    const ghost = { ...photo, id: 'd', type: 'ghost_note' };
    const anonymous = { ...photo, id: 'e', isAnonymous: true };
    expect(pulseMapPosts([], [photo, video, noPicture, ghost, anonymous], 0)).toEqual({
      posts: [photo, video],
      standIn: true,
    });
  });

  it('leaves the map to the events when there are some', () => {
    expect(pulseMapPosts([], [photo], 2).posts).toEqual([]);
  });

  it('uses the still of a video, never the video file', () => {
    expect(mediaPicture(video.media[0])).toBe('b.jpg');
    expect(mediaPicture({ cdn_url: 'x.webm' })).toBe('');
    expect(mediaPicture(undefined)).toBe('');
  });
});
