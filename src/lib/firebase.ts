/**
 * @module lib/firebase.ts
 * Firebase App, Analytics, and Cloud Messaging initialization helpers.
 */
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getAnalytics, isSupported as isAnalyticsSupported, logEvent, type Analytics } from 'firebase/analytics';
import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
  onMessage,
  type MessagePayload,
} from 'firebase/messaging';
import { ENV } from '@/config/env';

let analyticsInstance: Analytics | null = null;
/** Where the cookie box keeps the visitor's choice: 'all' or 'essential'. */
export const CONSENT_KEY = 'infliq_privacy_consent';
let initialized = false;

export function getFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) return getApps()[0];
  return initializeApp({
    apiKey: ENV.firebase.apiKey,
    authDomain: ENV.firebase.authDomain,
    projectId: ENV.firebase.projectId,
    storageBucket: ENV.firebase.storageBucket,
    messagingSenderId: ENV.firebase.messagingSenderId,
    appId: ENV.firebase.appId,
    measurementId: ENV.firebase.measurementId,
  });
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export function initFirebase(): FirebaseApp | null {
  if (typeof window === 'undefined') return null;
  const app = getFirebaseApp();
  if (!initialized) {
    initialized = true;
    if (hasAnalyticsConsent()) startAnalytics();
  }
  return app;
}

/** True only after "Accept all" in the cookie box. */
function hasAnalyticsConsent(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === 'all';
  } catch {
    return false;
  }
}

/** Starts Google Analytics; call it only once the visitor has agreed. */
export function startAnalytics(): void {
  void isAnalyticsSupported()
    .then((supported) => {
      if (supported && !analyticsInstance) analyticsInstance = getAnalytics(getFirebaseApp());
    })
    .catch(() => undefined);
}

export function logFirebaseEvent(eventName: string, params?: Record<string, unknown>): void {
  if (!analyticsInstance) return;
  try {
    logEvent(analyticsInstance, eventName, params);
  } catch {
    // ignore analytics errors in restricted contexts
  }
}

export async function requestFirebasePushToken(vapidKey?: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const supported = await isMessagingSupported();
    if (!supported) return null;
    const app = getFirebaseApp();
    const messaging = getMessaging(app);
    const key = vapidKey || ENV.firebase.vapidKey || undefined;
    const token = await getToken(messaging, key ? { vapidKey: key } : undefined);
    return token || null;
  } catch {
    return null;
  }
}

export async function subscribeFirebaseForegroundMessages(
  handler: (payload: MessagePayload) => void
): Promise<(() => void) | null> {
  if (typeof window === 'undefined') return null;
  try {
    const supported = await isMessagingSupported();
    if (!supported) return null;
    const messaging = getMessaging(getFirebaseApp());
    return onMessage(messaging, handler);
  } catch {
    return null;
  }
}
