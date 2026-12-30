import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '@/services/api/baseApi';
import { onSessionRenewed } from '@/lib/httpClient';
import { AUTH_STORAGE_KEY, loadPersistedSession } from '@/lib/tokenManager';
import authReducer, { syncTokens } from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import feedReducer from '@/store/slices/feedSlice';
import exploreReducer from '@/store/slices/exploreSlice';
import videosReducer from '@/store/slices/videosSlice';
import communityReducer from '@/store/slices/communitySlice';
import creationReducer from '@/store/slices/creationSlice';
import messagingReducer from '@/store/slices/messagingSlice';
import profileReducer from '@/store/slices/profileSlice';

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    auth: authReducer,
    ui: uiReducer,
    feed: feedReducer,
    explore: exploreReducer,
    videos: videosReducer,
    community: communityReducer,
    creation: creationReducer,
    messaging: messagingReducer,
    profile: profileReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }).concat(baseApi.middleware),
});

/** Takes over tokens renewed outside the store, so the used-up ones are never saved again. */
function syncSavedTokens() {
  const session = loadPersistedSession();
  const { user, accessToken } = store.getState().auth;
  if (!session.accessToken || session.accessToken === accessToken || session.user?.id !== user?.id) return;
  store.dispatch(
    syncTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt ?? null,
    })
  );
}

onSessionRenewed(syncSavedTokens);
window.addEventListener('storage', (event) => {
  if (event.key === AUTH_STORAGE_KEY && event.newValue) syncSavedTokens();
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export { useAppDispatch, useAppSelector } from './hooks';
export { useAuxSessionStore } from './auxSessionStore';
export * from './selectors';
