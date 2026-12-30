/**
 * @module store/slices/creationSlice.ts
 * Redux Toolkit state slice and reducers for the creation module.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  AUDIO_TRACKS,
  NEW_POST_TYPES,
  STUDIO_FILTERS,
  STUDIO_MEDIA_GALLERY,
} from '@/constants/creation';
import type {
  AudioTrack,
  LiveMessage,
  PostTypeOption,
  StudioFilter,
  StudioMediaItem,
} from '@/types';

export interface CreationSliceState {
  postTypes: PostTypeOption[];
  filters: StudioFilter[];
  gallery: StudioMediaItem[];
  tracks: AudioTrack[];
  postKind: string;
  step: 'dropzone' | 'editor' | 'details';
  selectedMedia: StudioMediaItem;
  activeFilter: StudioFilter;
  brightness: number;
  contrast: number;
  overlayText: string;
  textColor: string;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  /** Null until the user picks a track. */
  selectedAudio: AudioTrack | null;
  caption: string;
  location: string;
  publishedBanner: boolean;
  liveMessages: LiveMessage[];
  liveInput: string;
  isMuted: boolean;
  /** Changes after each submitted post, so the studio starts again empty. */
  composerId: number;
}

const initialState: CreationSliceState = {
  postTypes: NEW_POST_TYPES,
  filters: STUDIO_FILTERS,
  gallery: STUDIO_MEDIA_GALLERY,
  tracks: AUDIO_TRACKS,
  postKind: 'post',
  step: 'dropzone',
  selectedMedia: STUDIO_MEDIA_GALLERY[3],
  activeFilter: STUDIO_FILTERS[8],
  brightness: 100,
  contrast: 100,
  overlayText: '',
  textColor: '#ffffff',
  textAlign: 'center',
  selectedAudio: null,
  caption: '',
  location: '',
  publishedBanner: false,
  liveMessages: [],
  liveInput: '',
  isMuted: false,
  composerId: 0,
};

const creationSlice = createSlice({
  name: 'creation',
  initialState,
  reducers: {
    setPostKind(state, action: PayloadAction<string>) {
      state.postKind = action.payload;
    },
    setCreationStep(state, action: PayloadAction<'dropzone' | 'editor' | 'details'>) {
      state.step = action.payload;
    },
    setSelectedMedia(state, action: PayloadAction<StudioMediaItem>) {
      state.selectedMedia = action.payload;
    },
    setActiveFilter(state, action: PayloadAction<StudioFilter>) {
      state.activeFilter = action.payload;
    },
    setBrightness(state, action: PayloadAction<number>) {
      state.brightness = action.payload;
    },
    setContrast(state, action: PayloadAction<number>) {
      state.contrast = action.payload;
    },
    setOverlayText(state, action: PayloadAction<string>) {
      state.overlayText = action.payload;
    },
    setTextColor(state, action: PayloadAction<string>) {
      state.textColor = action.payload;
    },
    setTextAlign(state, action: PayloadAction<'left' | 'center' | 'right' | 'justify'>) {
      state.textAlign = action.payload;
    },
    setSelectedAudio(state, action: PayloadAction<AudioTrack | null>) {
      state.selectedAudio = action.payload;
    },
    setCreationCaption(state, action: PayloadAction<string>) {
      state.caption = action.payload;
    },
    setCreationLocation(state, action: PayloadAction<string>) {
      state.location = action.payload;
    },
    /** Empties every field of the post form; the kind of post stays. */
    resetComposer(state) {
      const { step, selectedMedia, activeFilter, brightness, contrast } = initialState;
      const { overlayText, textColor, textAlign, selectedAudio, caption, location } = initialState;
      Object.assign(state, { step, selectedMedia, activeFilter, brightness, contrast });
      Object.assign(state, { overlayText, textColor, textAlign, selectedAudio, caption, location });
      state.composerId += 1;
    },
    setPublishedBanner(state, action: PayloadAction<boolean>) {
      state.publishedBanner = action.payload;
    },
    setLiveInput(state, action: PayloadAction<string>) {
      state.liveInput = action.payload;
    },
    addLiveMessage(state, action: PayloadAction<string | undefined>) {
      const text = (action.payload ?? state.liveInput).trim();
      if (!text) return;
      state.liveMessages.push({
        id: `l-${Date.now()}`,
        user: 'You',
        text,
      });
      state.liveInput = '';
    },
    toggleCreationMute(state) {
      state.isMuted = !state.isMuted;
    },
  },
});

export const {
  setPostKind,
  setCreationStep,
  setSelectedMedia,
  setActiveFilter,
  setBrightness,
  setContrast,
  setOverlayText,
  setTextColor,
  setTextAlign,
  setSelectedAudio,
  setCreationCaption,
  setCreationLocation,
  resetComposer,
  setPublishedBanner,
  setLiveInput,
  addLiveMessage,
  toggleCreationMute,
} = creationSlice.actions;

export default creationSlice.reducer;
