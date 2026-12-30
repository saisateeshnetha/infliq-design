/**
 * @module store/slices/profileSlice.ts
 * Redux Toolkit state slice and reducers for the profile module.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  LANGUAGES_LIST,
  SETTINGS_GROUPS,
} from '@/constants/profileSettings';
import type {
  FollowingAccount,
  LanguageOption,
  PersonalFormState,
  SettingGroup,
  SettingsToggles,
  UserProfile,
} from '@/types';

export interface ProfileSliceState {
  userProfile: UserProfile;
  settingsGroups: SettingGroup[];
  languages: LanguageOption[];
  settingsSection: string;
  mobileSettingsDetailOpen: boolean;
  profileTab: string;
  personalForm: PersonalFormState;
  /** Whose details are in the form, so one account never keeps another's unsaved text. */
  profileId: string;
  savedNotice: string;
  toggles: SettingsToggles;
  selectedLanguage: string;
  followingList: FollowingAccount[];
}

const EMPTY_PROFILE: UserProfile = {
  name: '',
  headline: '',
  bio: '',
  email: '',
  username: '',
  phone: '',
  location: '',
  avatar: '',
  stats: {
    following: '0',
    followers: '0',
    posts: '0',
    shorts: '0',
  },
  gallery: [],
};

const PROFILE_FIELDS = ['name', 'username', 'email', 'phone', 'location', 'bio'] as const;

const initialState: ProfileSliceState = {
  userProfile: EMPTY_PROFILE,
  settingsGroups: SETTINGS_GROUPS,
  languages: LANGUAGES_LIST,
  settingsSection: 'personal-info',
  mobileSettingsDetailOpen: true,
  profileTab: 'posts',
  profileId: '',
  personalForm: {
    name: '',
    username: '',
    email: '',
    phone: '',
    location: '',
    bio: '',
  },
  savedNotice: '',
  toggles: {
    twoFactor: false,
    loginAlerts: true,
    pushAll: true,
    likesNotif: true,
    commentsNotif: true,
    mentionsNotif: true,
    followReqNotif: true,
    emailDigest: true,
    privateAccount: false,
    activityStatus: true,
    allowTagging: true,
    autoDownload: true,
    reduceMotion: false,
    highContrast: false,
    captions: false,
    largeText: false,
  },
  selectedLanguage: (() => {
    try {
      return typeof window !== 'undefined'
        ? window.localStorage.getItem('infliq_language') || 'en-us'
        : 'en-us';
    } catch {
      return 'en-us';
    }
  })(),
  followingList: [],
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setSettingsSection(state, action: PayloadAction<string>) {
      state.settingsSection = action.payload;
    },
    setMobileSettingsDetailOpen(state, action: PayloadAction<boolean>) {
      state.mobileSettingsDetailOpen = action.payload;
    },
    setProfileTab(state, action: PayloadAction<string>) {
      state.profileTab = action.payload;
    },
    setPersonalForm(
      state,
      action: PayloadAction<PersonalFormState | ((prev: PersonalFormState) => PersonalFormState)>
    ) {
      if (typeof action.payload === 'function') {
        state.personalForm = action.payload(state.personalForm);
      } else {
        state.personalForm = action.payload;
      }
    },
    setSavedNotice(state, action: PayloadAction<string>) {
      state.savedNotice = action.payload;
    },
    toggleSetting(state, action: PayloadAction<string>) {
      const key = action.payload;
      state.toggles[key] = !state.toggles[key];
    },
    setSelectedLanguage(state, action: PayloadAction<string>) {
      state.selectedLanguage = action.payload;
    },
    hydrateProfileFromApi(
      state,
      action: PayloadAction<{
        name?: string;
        username?: string;
        email?: string | null;
        phone?: string | null;
        location?: string | null;
        bio?: string | null;
        avatar?: string | null;
        id?: string;
      }>
    ) {
      const u = action.payload;
      const sameUser = !u.id || u.id === state.profileId;
      if (u.id) state.profileId = u.id;
      for (const key of PROFILE_FIELDS) {
        if (u[key] === undefined) continue;
        // The server sends null for details that were never filled in.
        const saved = u[key] ?? '';
        const edited = sameUser && state.personalForm[key] !== (state.userProfile[key] ?? '');
        state.userProfile[key] = saved;
        if (!edited) state.personalForm[key] = saved;
      }
      if (u.avatar) {
        state.userProfile.avatar = u.avatar;
      }
    },
    hydrateTogglesFromApi(state, action: PayloadAction<Partial<SettingsToggles>>) {
      Object.assign(state.toggles, action.payload);
    },
  },
});

export const {
  setSettingsSection,
  setMobileSettingsDetailOpen,
  setProfileTab,
  setPersonalForm,
  setSavedNotice,
  toggleSetting,
  setSelectedLanguage,
  hydrateProfileFromApi,
  hydrateTogglesFromApi,
} = profileSlice.actions;

export default profileSlice.reducer;
