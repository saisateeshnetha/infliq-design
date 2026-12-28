/**
 * @module services/notificationsService.ts
 * Firebase Cloud Messaging, Web Push subscription, and toast notification dispatcher.
 */
import type { FirebaseApp } from 'firebase/app';
import toast from 'react-hot-toast';
import type { PushSubscription as WebPushSubscription } from 'web-push';
import { API_ENDPOINTS } from '../api/endpoints';
import { httpClient } from '../lib/httpClient';
import {
  getFirebaseApp,
  requestFirebasePushToken,
  subscribeFirebaseForegroundMessages,
} from '../lib/firebase';

const FCM_TOKEN_STORAGE_KEY = 'infliq_fcm_token';

export function getFirebaseClientApp(): FirebaseApp {
  return getFirebaseApp();
}

export function getStoredFcmToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function registerFcmDeviceWithBackend(vapidPublicKey?: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  if (Notification.permission !== 'granted') return null;
  const fcmToken = await requestFirebasePushToken(vapidPublicKey);
  if (!fcmToken) return null;
  try {
    window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, fcmToken);
  } catch {
    // ignore storage quota errors
  }
  try {
    await httpClient.post(API_ENDPOINTS.NOTIFICATIONS.DEVICES, {
      token: fcmToken,
      platform: 'web',
      deviceName: navigator.userAgent.slice(0, 80) || 'Web Browser',
    });
  } catch {
    // ignore transient registration failures
  }
  return fcmToken;
}

export async function unregisterFcmDeviceFromBackend(): Promise<void> {
  const token = getStoredFcmToken();
  if (!token) return;
  try {
    await httpClient.delete(API_ENDPOINTS.NOTIFICATIONS.DEVICES, {
      data: { token },
    });
  } catch {
    // ignore network failures during logout
  } finally {
    try {
      window.localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
}

export async function registerBrowserPushSubscription(vapidPublicKey?: string): Promise<string> {
  getFirebaseClientApp();
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const permission =
    Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission;
  if (permission !== 'granted') {
    return permission;
  }
  const fcmToken = await registerFcmDeviceWithBackend(vapidPublicKey);
  if (fcmToken) {
    toast.success('Push notifications active');
    return fcmToken;
  }
  toast.success('Browser notification permission granted');
  return vapidPublicKey ? `sub_${vapidPublicKey.slice(0, 8)}` : 'granted';
}

export { subscribeFirebaseForegroundMessages };

export function buildWebPushPayload(
  subscription: PushSubscription
): WebPushSubscription {
  const json = subscription.toJSON();
  return {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: json.keys?.p256dh ?? '',
      auth: json.keys?.auth ?? '',
    },
  };
}

export function notifyUser(message: string): void {
  toast.success(message);
}
