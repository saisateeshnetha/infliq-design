/**
 * @module store/slices/communitySlice.ts
 * Redux Toolkit state slice and reducers for the community module.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CommunityItem } from '../../types';

export interface CommunitySliceState {
  viewMode: 'home' | 'directory';
  featured: CommunityItem[];
  directory: CommunityItem[];
  bookmarkedIds: string[];
  countryFilter: string;
  searchTerm: string;
}

const initialState: CommunitySliceState = {
  viewMode: 'home',
  featured: [],
  directory: [],
  bookmarkedIds: [],
  countryFilter: 'All Regions',
  searchTerm: '',
};

const communitySlice = createSlice({
  name: 'community',
  initialState,
  reducers: {
    setCommunityViewMode(state, action: PayloadAction<'home' | 'directory'>) {
      state.viewMode = action.payload;
    },
    setCountryFilter(state, action: PayloadAction<string>) {
      state.countryFilter = action.payload;
    },
    setCommunitySearchTerm(state, action: PayloadAction<string>) {
      state.searchTerm = action.payload;
    },
    toggleJoinFeatured(state, action: PayloadAction<string>) {
      state.featured = state.featured.map((c) =>
        c.id === action.payload ? { ...c, joined: !c.joined } : c
      );
    },
    toggleJoinDirectory(state, action: PayloadAction<string>) {
      state.directory = state.directory.map((c) =>
        c.id === action.payload ? { ...c, joined: !c.joined } : c
      );
    },
    toggleBookmarkDirectory(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.bookmarkedIds.includes(id)) {
        state.bookmarkedIds = state.bookmarkedIds.filter((item) => item !== id);
      } else {
        state.bookmarkedIds.push(id);
      }
      state.directory = state.directory.map((c) =>
        c.id === id ? { ...c, bookmarked: !c.bookmarked } : c
      );
    },
  },
});

export const {
  setCommunityViewMode,
  setCountryFilter,
  setCommunitySearchTerm,
  toggleJoinFeatured,
  toggleJoinDirectory,
  toggleBookmarkDirectory,
} = communitySlice.actions;

export default communitySlice.reducer;
