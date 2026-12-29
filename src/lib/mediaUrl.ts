/**
 * @module lib/mediaUrl.ts
 * Resolves relative API/CDN media paths against the configured CDN or API base URL,
 * falling back to the default user avatar when no image URL is present.
 */
import defaultAvatar from '../assets/default-avatar.svg';
import { ENV } from '../config/env';

export const DEFAULT_AVATAR_FALLBACK = defaultAvatar;
export const INFLIQ_LOGO_FALLBACK = defaultAvatar;

export function resolveMediaUrl(url?: string | null, fallbackToAvatar = false): string {
  if (!url) return fallbackToAvatar ? defaultAvatar : '';
  const trimmed = url.trim();
  if (!trimmed) return fallbackToAvatar ? defaultAvatar : '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  const base = (ENV.cdnBaseUrl || ENV.apiBaseUrl).replace(/\/+$/, '');
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
}
