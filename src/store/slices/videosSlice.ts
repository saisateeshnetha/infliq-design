/**
 * @module store/slices/videosSlice.ts
 * Redux Toolkit state slice and reducers for the videos module.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { VISION_CATEGORIES } from '@/constants/videos';
import type { ShortItem, VisionVideo } from '@/types';

export interface VideosSliceState {
  mode: 'shorts' | 'vision';
  shorts: ShortItem[];
  currentShortIndex: number;
  visionCategory: string;
  visionVideos: VisionVideo[];
  categories: string[];
  watchingVideo: VisionVideo | null;
  savedVideos: Record<string, boolean>;
  autoplay: boolean;
}

const initialState: VideosSliceState = {
  mode: 'shorts',
  shorts: [],
  currentShortIndex: 0,
  visionCategory: 'All',
  visionVideos: [],
  categories: VISION_CATEGORIES,
  watchingVideo: null,
  savedVideos: {},
  autoplay: true,
};

const videosSlice = createSlice({
  name: 'videos',
  initialState,
  reducers: {
    setVideosMode(state, action: PayloadAction<'shorts' | 'vision'>) {
      state.mode = action.payload;
    },
    setShortIndex(state, action: PayloadAction<number>) {
      state.currentShortIndex = Math.max(0, action.payload);
    },
    nextShort(state, action: PayloadAction<number | undefined>) {
      const total = action.payload ?? state.shorts.length;
      if (total <= 0) return;
      state.currentShortIndex = (state.currentShortIndex + 1) % total;
    },
    prevShort(state, action: PayloadAction<number | undefined>) {
      const total = action.payload ?? state.shorts.length;
      if (total <= 0) return;
      state.currentShortIndex = (state.currentShortIndex - 1 + total) % total;
    },
    toggleLikeShort(state, action: PayloadAction<string>) {
      state.shorts = state.shorts.map((s) =>
        s.id === action.payload
          ? { ...s, liked: !s.liked, likes: s.liked ? s.likes - 1 : s.likes + 1 }
          : s
      );
    },
    setVisionCategory(state, action: PayloadAction<string>) {
      state.visionCategory = action.payload;
    },
    setWatchingVideo(state, action: PayloadAction<VisionVideo | null>) {
      state.watchingVideo = action.payload;
    },
    toggleSaveVideo(state, action: PayloadAction<string>) {
      const id = action.payload;
      state.savedVideos[id] = !state.savedVideos[id];
    },
    toggleAutoplay(state) {
      state.autoplay = !state.autoplay;
    },
    prependShort(state, action: PayloadAction<ShortItem>) {
      if (!state.shorts.some((s) => s.id === action.payload.id)) {
        state.shorts.unshift(action.payload);
        state.currentShortIndex = 0;
      }
    },
    removeShortById(state, action: PayloadAction<string>) {
      state.shorts = state.shorts.filter((s) => s.id !== action.payload);
      if (state.currentShortIndex >= state.shorts.length) {
        state.currentShortIndex = 0;
      }
    },
  },
});

export const {
  setVideosMode,
  setShortIndex,
  nextShort,
  prevShort,
  toggleLikeShort,
  setVisionCategory,
  setWatchingVideo,
  toggleSaveVideo,
  toggleAutoplay,
  prependShort,
  removeShortById,
} = videosSlice.actions;

export default videosSlice.reducer;
