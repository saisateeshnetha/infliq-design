import { describe, expect, it } from 'vitest';
import type { ShortItem } from '@/types';
import { popularVideos, stripIndex } from '@/utils/feedStrips';

const short = (id: string, likes: number, rest: Partial<ShortItem> = {}) =>
  ({ id, likes, creator: id, image: `${id}.jpg`, ...rest }) as ShortItem;

describe('feed rows', () => {
  it('come after their post, or after the last one in a short feed', () => {
    expect(stripIndex(3, 10)).toBe(2);
    expect(stripIndex(3, 1)).toBe(0);
    expect(stripIndex(3, 0)).toBe(-1);
  });

  it('list the most liked shorts and keep their place in the Shorts list', () => {
    const shown = popularVideos([short('a', 2), short('b', 9), short('c', 5)], 2);
    expect(shown.map((v) => [v.id, v.index])).toEqual([
      ['b', 1],
      ['c', 2],
    ]);
  });

  it('use the video file when a short has no picture, and skip those with neither', () => {
    const shown = popularVideos([
      short('a', 1, { image: '', streamUrl: 'a.m3u8', fallbackUrl: 'a.mp4' }),
      short('b', 1, { image: '', streamUrl: 'b.m3u8' }),
    ]);
    expect(shown.map((v) => [v.id, v.file])).toEqual([['a', 'a.mp4']]);
  });
});
