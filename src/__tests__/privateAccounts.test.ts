import { describe, expect, it } from 'vitest';
import { errorMessage, leftOutPosts, loadErrorText, privateAccountOwner } from '@/utils/apiShapes';

const privateError = {
  status: 403,
  data: { code: 'PRIVATE_ACCOUNT', author: { id: 'u1', username: 'maria', name: 'Maria' } },
};

describe('private accounts and busy-server answers', () => {
  it('explains why a post cannot be shown', () => {
    expect(loadErrorText(undefined)).toBe('');
    expect(loadErrorText(privateError)).toBe('This account is private');
    expect(loadErrorText({ status: 403, data: { code: 'BLOCKED' } })).toBe('You cannot see this post');
    expect(loadErrorText({ status: 404 })).toBe('This post is no longer available');
    expect(loadErrorText({ status: 503 })).toBe('Please try again');
  });

  it('finds the owner to follow only when the answer names one', () => {
    expect(privateAccountOwner(privateError)?.id).toBe('u1');
    expect(privateAccountOwner({ status: 403, data: { code: 'PRIVATE_ACCOUNT' } })).toBeNull();
  });

  it('never calls a timed-out or refused change a success', () => {
    expect(errorMessage({ status: 503, data: { message: 'PRIVACY_UPDATE_FAILED' } }, 'x')).toBe('Please try again');
    expect(errorMessage({ status: 504 }, 'x')).toMatch(/Check if it worked/);
    expect(errorMessage({ isAxiosError: true, response: { status: 503 } }, 'x')).toBe('Please try again');
    expect(errorMessage({ status: 400, data: { message: 'Bad name' } }, 'x')).toBe('Bad name');
  });

  it('lists the posts a metrics answer left out', () => {
    expect(leftOutPosts(['a', 'b'], { a: {} })).toEqual(['b']);
    expect(leftOutPosts(['a', 'b'], {})).toEqual([]);
  });
});
