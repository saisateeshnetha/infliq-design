import { describe, expect, it, vi } from 'vitest';
import { groupForDate, notificationPostId } from '@/hooks/controllers/useMessagingController';
import { parseUnreadCount } from '@/hooks/useNotificationStream';
import { asList, errorMessage, formatDate, formatDuration, formatTimeAgo, isCommentsDisabledError, pick, runAction, toEngagementControls, toPerson, toPlainText, runOrUndo, NO_CONNECTION_MESSAGE } from '@/utils/apiShapes';
import { normalizeApiError } from '@/utils/errorHandler';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

describe('apiShapes', () => {
  it('keeps only object rows', () => {
    expect(asList([{ id: 1 }, null, 'x'])).toEqual([{ id: 1 }]);
    expect(asList(undefined)).toEqual([]);
  });

  it('picks the first present key and keeps zero', () => {
    expect(pick({ a: null, b: '', c: 0 }, 'a', 'b', 'c')).toBe('0');
    expect(pick(undefined, 'a')).toBe('');
  });

  it('reads people returned directly or nested under user', () => {
    const user = { id: 'u1', name: 'Asha', username: 'asha', isVerified: true };
    expect(toPerson(user)).toMatchObject({ id: 'u1', name: 'Asha', verified: true });
    expect(toPerson({ role: 'owner', user })).toMatchObject({ id: 'u1', username: 'asha' });
  });

  it('reads owner engagement settings in either casing, off by default', () => {
    expect(toEngagementControls(undefined)).toEqual({ hideLikeCount: false, hideShareCount: false, commentsDisabled: false });
    expect(toEngagementControls({ hideLikeCount: true, comments_disabled: true })).toEqual({
      hideLikeCount: true,
      hideShareCount: false,
      commentsDisabled: true,
    });
    expect(isCommentsDisabledError({ status: 403, data: { code: 'COMMENTS_DISABLED' } })).toBe(true);
    expect(isCommentsDisabledError(new Error('x'))).toBe(false);
  });

  it('returns empty text for invalid dates', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate('nope')).toBe('');
  });

  it('reports the real outcome of a mutation', async () => {
    expect(await runAction({ unwrap: async () => ({}) }, 'ok', 'bad')).toBe(true);
    const failing = { unwrap: () => Promise.reject({ data: { error: 'Denied' } }) };
    expect(await runAction(failing, 'ok', 'bad')).toBe(false);
    expect(errorMessage({ data: { error: 'Denied' } }, 'bad')).toBe('Denied');
    expect(errorMessage(new Error('x'), 'bad')).toBe('bad');
  });
});

describe('notification helpers', () => {
  it('groups by local calendar day', () => {
    const now = new Date(2026, 0, 1, 9);
    expect(groupForDate(new Date(2026, 0, 1, 0, 1), now)).toBe('Today');
    expect(groupForDate(new Date(2025, 11, 31, 23, 59), now)).toBe('Yesterday');
    expect(groupForDate(new Date(2025, 11, 30, 23, 59), now)).toBe('Earlier');
  });

  it('parses unread counts from stream blocks', () => {
    expect(parseUnreadCount('event: unread\ndata: {"unreadCount":3}')).toBe(3);
    expect(parseUnreadCount('data: {"count":0}')).toBe(0);
    expect(parseUnreadCount(': ping')).toBeNull();
    expect(parseUnreadCount('data: oops')).toBeNull();
  });
});

describe('notification targets', () => {
  it('finds the post for comment_like and reply notifications', () => {
    const data = { postId: 'p1', commentId: 'c1' };
    expect(notificationPostId({ type: 'comment_like', targetType: 'post', targetId: 'p1', data })).toBe('p1');
    expect(notificationPostId({ type: 'reply', targetType: 'post', targetId: 'p2', data: null })).toBe('p2');
    expect(notificationPostId({ type: 'follow', targetType: 'user', targetId: 'u1' })).toBeUndefined();
  });
});

describe('text helpers', () => {
  it('formats relative times', () => {
    const now = new Date(2026, 5, 15, 12).getTime();
    const ago = (minutes: number) => formatTimeAgo(new Date(now - minutes * 60_000).toISOString(), now);
    expect([ago(0), ago(30), ago(60), ago(300), ago(1440), ago(4320)]).toEqual([
      'Just now', '30 min ago', '1 hour ago', '5 hours ago', '1 day ago', '3 days ago',
    ]);
    expect(ago(10_080)).toBe(new Date(now - 10_080 * 60_000).toLocaleDateString());
    expect(formatTimeAgo('oops', now)).toBe('');
    expect(formatTimeAgo(undefined, now)).toBe('');
  });

  it('formats durations', () => {
    expect(formatDuration(90)).toBe('2 min');
    expect(formatDuration(3900)).toBe('1 h 5 min');
  });

  it('turns stored HTML into text without markup', () => {
    expect(toPlainText('Plain < text')).toBe('Plain < text');
    expect(toPlainText('<p>One</p><p>Two<script>x</script></p>')).not.toContain('<');
  });
});

describe('no connection', () => {
  const fails = (error: unknown) => ({ unwrap: () => Promise.reject(error) });

  it('says there is no connection instead of a general failure', () => {
    expect(errorMessage({ status: 'FETCH_ERROR', error: 'x' }, 'bad')).toBe(NO_CONNECTION_MESSAGE);
    expect(errorMessage({ isAxiosError: true, code: 'ERR_NETWORK' }, 'bad')).toBe(NO_CONNECTION_MESSAGE);
    expect(errorMessage(new TypeError('Failed to fetch'), 'bad')).toBe(NO_CONNECTION_MESSAGE);
    expect(errorMessage({ status: 500, data: {} }, 'bad')).toBe('bad');
    expect(normalizeApiError({ status: 'FETCH_ERROR' }).message).toBe(NO_CONNECTION_MESSAGE);
  });

  it('puts the old value back only when the change was not saved', async () => {
    const undo = vi.fn();
    await runOrUndo({ unwrap: async () => ({}) }, undo, 'bad');
    expect(undo).not.toHaveBeenCalled();
    await runOrUndo(fails({ status: 'FETCH_ERROR' }), undo, 'bad');
    expect(undo).toHaveBeenCalledOnce();
  });
});
