/** Submitted forms must come back empty, and a refused comment must return to its box. */
import { describe, expect, it } from 'vitest';
import authReducer, { setCredentials, setIdentifier, setPassword } from '@/store/slices/authSlice';
import creationReducer, {
  resetComposer,
  setCreationCaption,
  setCreationLocation,
  setCreationStep,
  setOverlayText,
  setPostKind,
  setSelectedAudio,
} from '@/store/slices/creationSlice';
import feedReducer, {
  addCommentToPost,
  setActivePostModal,
  setCommentInput,
  undoComment,
} from '@/store/slices/feedSlice';

const init = { type: '@@INIT' };

describe('form clearing', () => {
  it('forgets the typed login details after signing in', () => {
    let state = authReducer(undefined, init);
    state = authReducer(state, setIdentifier('someone'));
    state = authReducer(state, setPassword('typed-value'));
    state = authReducer(
      state,
      setCredentials({ accessToken: 'a', refreshToken: 'r', user: { id: 'u', username: 'someone' } } as never)
    );
    expect(state).toMatchObject({ identifier: '', password: '', showPassword: false, isAuthenticated: true });
  });

  it('empties the post form but keeps the kind of post', () => {
    const start = creationReducer(undefined, init);
    let state = start;
    for (const action of [
      setPostKind('story'),
      setCreationStep('details'),
      setCreationCaption('Hello'),
      setCreationLocation('Pune'),
      setOverlayText('Text'),
      setSelectedAudio({ id: 't1', title: 'Track', artist: 'A', bpm: 'lofi', duration: '0:30', cover: '' }),
      resetComposer(),
    ]) {
      state = creationReducer(state, action);
    }
    expect(state).toEqual({ ...start, postKind: 'story', composerId: 1 });
  });

  it('clears a sent comment, returns a refused one, and forgets it when the post closes', () => {
    let state = feedReducer(undefined, init);
    state = feedReducer(state, setCommentInput('Nice'));
    state = feedReducer(state, addCommentToPost({ postId: 'p', id: 'c1', text: 'Nice' }));
    expect(state.commentInput).toBe('');
    expect(state.extraCommentsByPostId.p).toHaveLength(1);

    state = feedReducer(state, undoComment({ postId: 'p', id: 'c1', text: 'Nice' }));
    expect(state.commentInput).toBe('Nice');
    expect(state.extraCommentsByPostId.p).toHaveLength(0);

    state = feedReducer(state, setActivePostModal(null));
    expect(state.commentInput).toBe('');
  });
});
