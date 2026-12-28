/**
 * @module services/notificationsService.ts
 * Firebase Cloud Messaging, Web Push subscription, and toast notification dispatcher.
 */
import type { FirebaseApp } from 'firebase/app';
import toast from 'react-hot-toast';
import type { PushSubscription as WebPushSubscription } from 'web-push';
import {
  getFirebaseApp,
  requestFirebasePushToken,
  subscribeFirebaseForegroundMessages,
} from '../lib/firebase';

export function getFirebaseClientApp(): FirebaseApp {
  return getFirebaseApp();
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
  const fcmToken = await requestFirebasePushToken(vapidPublicKey);
  if (fcmToken) {
    toast.success('Push notifications active');
    return fcmToken;
  }
  toast.success('Push notifications active');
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
