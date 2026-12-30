import { expect, it } from 'vitest';
import { mapApiPost } from '@/hooks/controllers/useFeedController';
import { isInRange } from '@/utils/dateRange';

it('filters by today and by the Monday to Sunday week', () => {
  const now = new Date(2026, 11, 30, 16); // Wednesday
  const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();
  expect(isInRange(at(30, 0), 'today', now)).toBe(true);
  expect(isInRange(at(31, 0), 'today', now)).toBe(false);
  expect(isInRange(at(28, 0), 'week', now)).toBe(true);
  expect(isInRange(at(27, 23), 'week', now)).toBe(false);
  expect(isInRange(new Date(2027, 0, 3, 23).getTime(), 'week', now)).toBe(true);
  expect(isInRange(new Date(2027, 0, 4).getTime(), 'week', now)).toBe(false);
  expect(isInRange(undefined, 'all', now)).toBe(true);
  expect(isInRange(undefined, 'today', now)).toBe(false);
});

it('hides who wrote an anonymous ghost note, and keeps the id only for its owner', () => {
  const other = mapApiPost({ id: 'g', is_anonymous: true, author: null, author_id: null });
  expect(other).toMatchObject({ author: 'Anonymous', authorId: '', username: '' });
  const own = mapApiPost({ id: 'g', isAnonymous: true, author: { id: 'me', name: 'Real Name', username: 'real' } });
  expect(own).toMatchObject({ author: 'Anonymous', authorId: 'me', username: '', verified: false });
});
