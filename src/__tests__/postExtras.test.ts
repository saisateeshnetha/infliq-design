/** Comment likes and post music must follow what the server sends. */
import { describe, expect, it } from 'vitest';
import { commentLike, mapApiComments } from '@/utils/comments';
import { toPostAudio } from '@/utils/postAudio';

describe('comment likes', () => {
  const [comment] = mapApiComments([{ id: 'c1', body: 'Hi', likes_count: 1, isLiked: true }]);

  it('keeps a like after the page is loaded again', () => {
    expect(commentLike(comment!, {})).toEqual({ liked: true, likes: 1 });
  });

  it('counts a tap once', () => {
    expect(commentLike(comment!, { c1: false })).toEqual({ liked: false, likes: 0 });
    expect(commentLike(comment!, { c1: true })).toEqual({ liked: true, likes: 1 });
  });
});

describe('post music', () => {
  it('reads the picked part of a track', () => {
    const audio_track = { id: 't', title: 'Song', artist: 'A', audio_url: 'https://x.test/a.mp3', startSeconds: 3, endSeconds: 9 };
    expect(toPostAudio({ audio_track })).toMatchObject({ title: 'Song', artist: 'A', start: 3, end: 9 });
  });

  it('shows only the name when there is no file, and nothing when there is no music', () => {
    expect(toPostAudio({ audio_track: { title: 'Old song' } })?.url).toBe('');
    expect(toPostAudio({ audio_track: null })).toBeUndefined();
  });
});
