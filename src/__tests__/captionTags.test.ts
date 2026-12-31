import { describe, expect, it } from 'vitest';
import { captionWithoutTags } from '@/utils/apiShapes';
import { compactCount } from '@/utils/localeFormatter';

describe('captionWithoutTags', () => {
  it('drops only the closing hashtags that are listed under the post', () => {
    expect(captionWithoutTags('A day out.\n#Nature #Travel', ['#Nature', 'travel'])).toBe('A day out.');
    expect(captionWithoutTags('Love #Nature a lot', ['#Nature'])).toBe('Love #Nature a lot');
    expect(captionWithoutTags('Hello #New', ['#Nature'])).toBe('Hello #New');
    expect(captionWithoutTags('#Nature', ['#Nature'])).toBe('');
  });
});

describe('compactCount', () => {
  it('shortens big numbers and leaves other text alone', () => {
    expect(compactCount(184500)).toBe('184.5K');
    expect(compactCount('12')).toBe('12');
    expect(compactCount('20.5k')).toBe('20.5k');
  });
});
