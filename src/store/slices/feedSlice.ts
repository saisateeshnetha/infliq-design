/**
 * @module store/slices/feedSlice.ts
 * Redux Toolkit state slice and reducers for the feed module.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  BuzzItem,
  FeedComment,
  FeedPost,
  FollowRequest,
  PopularProfile,
  StoryItem,
} from '@/types';

export interface FeedSliceState {
  stories: StoryItem[];
  posts: FeedPost[];
  requests: FollowRequest[];
  popularProfiles: PopularProfile[];
  buzzItems: BuzzItem[];
  activeStoryIndex: number | null;
  activePostModalId: string | null;
  activeExtraPost: FeedPost | null;
  commentInput: string;
  likedOverrides: Record<string, boolean>;
  deletedPostIds: Record<string, boolean>;
  followedOverrides: Record<string, boolean>;
  acceptedRequestIds: Record<string, boolean>;
  declinedRequestIds: Record<string, boolean>;
  extraCommentsByPostId: Record<string, FeedComment[]>;
}

const initialState: FeedSliceState = {
  stories: [],
  posts: [],
  requests: [],
  popularProfiles: [],
  buzzItems: [],
  activeStoryIndex: null,
  activePostModalId: null,
  activeExtraPost: null,
  commentInput: '',
  likedOverrides: {},
  deletedPostIds: {},
  followedOverrides: {},
  acceptedRequestIds: {},
  declinedRequestIds: {},
  extraCommentsByPostId: {},
};

const feedSlice = createSlice({
  name: 'feed',
  initialState,
  reducers: {
    setActiveStoryIndex(state, action: PayloadAction<number | null>) {
      state.activeStoryIndex = action.payload;
    },
    setActivePostModal(state, action: PayloadAction<FeedPost | null>) {
      if (!action.payload) {
        state.activePostModalId = null;
        state.activeExtraPost = null;
        state.commentInput = '';
        return;
      }
      const inFeed = state.posts.some((p) => p.id === action.payload!.id);
      if (inFeed) {
        state.activePostModalId = action.payload.id;
        state.activeExtraPost = null;
      } else {
        state.activePostModalId = null;
        state.activeExtraPost = action.payload;
      }
    },
    setCommentInput(state, action: PayloadAction<string>) {
      state.commentInput = action.payload;
    },
    toggleLikePost(
      state,
      action: PayloadAction<string | { postId: string; wasLiked?: boolean }>
    ) {
      const postId = typeof action.payload === 'string' ? action.payload : action.payload.postId;
      const inLocalPosts = state.posts.some((p) => p.id === postId);
      const localPost = state.posts.find((p) => p.id === postId);
      const currentLiked =
        state.likedOverrides[postId] ??
        (inLocalPosts
          ? Boolean(localPost?.liked)
          : typeof action.payload === 'string'
            ? false
            : Boolean(action.payload.wasLiked));
      const nextLiked = !currentLiked;
      state.likedOverrides[postId] = nextLiked;
      state.posts = state.posts.map((p) =>
        p.id === postId
          ? { ...p, liked: nextLiked, likes: nextLiked ? p.likes + 1 : Math.max(0, p.likes - 1) }
          : p
      );
      if (state.activeExtraPost && state.activeExtraPost.id === postId) {
        state.activeExtraPost = {
          ...state.activeExtraPost,
          liked: nextLiked,
          likes: nextLiked
            ? state.activeExtraPost.likes + 1
            : Math.max(0, state.activeExtraPost.likes - 1),
        };
      }
    },
    addCommentToPost(
      state,
      action: PayloadAction<{ postId: string; id?: string; text?: string; author?: string; avatar?: string }>
    ) {
      const text = (action.payload.text ?? state.commentInput).trim();
      if (!text) return;
      const newComment = {
        id: action.payload.id || `c-${Date.now()}`,
        author: action.payload.author || 'You',
        avatar: action.payload.avatar || '',
        time: 'Just now',
        text,
        likes: 0,
        replies: 0,
      };
      const existingExtra = state.extraCommentsByPostId[action.payload.postId] || [];
      state.extraCommentsByPostId[action.payload.postId] = [newComment, ...existingExtra];
      state.posts = state.posts.map((p) =>
        p.id === action.payload.postId
          ? {
              ...p,
              commentsCount: p.commentsCount + 1,
              comments: [newComment, ...(p.comments || [])],
            }
          : p
      );
      if (state.activeExtraPost && state.activeExtraPost.id === action.payload.postId) {
        state.activeExtraPost = {
          ...state.activeExtraPost,
          commentsCount: state.activeExtraPost.commentsCount + 1,
          comments: [newComment, ...(state.activeExtraPost.comments || [])],
        };
      }
      state.commentInput = '';
    },
    /** Takes back a comment the server refused and returns its text to the box. */
    undoComment(state, action: PayloadAction<{ postId: string; id: string; text: string }>) {
      const { postId, id, text } = action.payload;
      const without = (p: FeedPost) =>
        p.id === postId
          ? { ...p, commentsCount: p.commentsCount - 1, comments: (p.comments || []).filter((c) => c.id !== id) }
          : p;
      state.extraCommentsByPostId[postId] = (state.extraCommentsByPostId[postId] || []).filter((c) => c.id !== id);
      state.posts = state.posts.map(without);
      if (state.activeExtraPost) state.activeExtraPost = without(state.activeExtraPost);
      state.commentInput ||= text;
    },
    acceptRequest(state, action: PayloadAction<string>) {
      state.acceptedRequestIds[action.payload] = true;
      state.requests = state.requests.map((r) =>
        r.id === action.payload ? { ...r, status: 'accepted', accepted: true } : r
      );
    },
    declineRequest(state, action: PayloadAction<string>) {
      state.declinedRequestIds[action.payload] = true;
      state.requests = state.requests.filter((r) => r.id !== action.payload);
    },
    toggleFollowProfile(
      state,
      action: PayloadAction<string | { profileId: string; wasFollowing?: boolean }>
    ) {
      const profileId =
        typeof action.payload === 'string' ? action.payload : action.payload.profileId;
      const localProf = state.popularProfiles.find((p) => p.id === profileId);
      const currentFollowing =
        state.followedOverrides[profileId] ??
        (localProf
          ? Boolean(localProf.following)
          : typeof action.payload === 'string'
            ? false
            : Boolean(action.payload.wasFollowing));
      const nextFollowing = !currentFollowing;
      state.followedOverrides[profileId] = nextFollowing;
      state.popularProfiles = state.popularProfiles.map((p) =>
        p.id === profileId ? { ...p, following: nextFollowing } : p
      );
    },
    prependPost(state, action: PayloadAction<FeedPost>) {
      if (!state.posts.some((p) => p.id === action.payload.id)) {
        state.posts.unshift(action.payload);
      }
    },
    removePostById(state, action: PayloadAction<string>) {
      state.deletedPostIds[action.payload] = true;
      state.posts = state.posts.filter((p) => p.id !== action.payload);
    },
    prependStory(state, action: PayloadAction<StoryItem>) {
      if (!state.stories.some((s) => s.id === action.payload.id)) {
        state.stories.unshift(action.payload);
      }
    },
    removeStoryById(state, action: PayloadAction<string>) {
      state.stories = state.stories.filter((s) => s.id !== action.payload);
    },
  },
});

export const {
  setActiveStoryIndex,
  setActivePostModal,
  setCommentInput,
  toggleLikePost,
  addCommentToPost,
  undoComment,
  acceptRequest,
  declineRequest,
  toggleFollowProfile,
  prependPost,
  removePostById,
  prependStory,
  removeStoryById,
} = feedSlice.actions;

export default feedSlice.reducer;
