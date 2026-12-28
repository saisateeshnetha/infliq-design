/**
 * @module config/env.ts
 * Centralized runtime environment configuration for API, WebSocket, LiveKit, CDN, Maps, and Sentry.
 */
export const ENV = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'https://16.112.220.169.sslip.io',
  useMockApi: import.meta.env.VITE_USE_MOCK_API === 'true',
  wsUrl: import.meta.env.VITE_WS_URL || 'wss://realtime.infliq.app',
  livekitUrl: import.meta.env.VITE_LIVEKIT_URL || 'wss://livekit.infliq.app',
  cdnBaseUrl: import.meta.env.VITE_CDN_BASE_URL || '',
  region: import.meta.env.VITE_APP_REGION || 'global-edge',
  googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  sentryDsn: import.meta.env.VITE_SENTRY_DSN || '',
  tokenRefreshBufferMs: 60_000,
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCJiWEa6Y_cY7D-dmt2zA8KJSkZ6xrEUHA',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'infliq-12e15.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'infliq-12e15',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'infliq-12e15.firebasestorage.app',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '808188218779',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:808188218779:web:5f89b2a49b78ae1a0d653e',
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-RZQNKFXZLG',
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY || '',
  },
} as const;
