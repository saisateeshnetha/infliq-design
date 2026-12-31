/**
 * @module utils/apiShapes.ts
 * Defensive readers for loosely typed API payloads plus a shared mutation feedback helper.
 */
import toast from 'react-hot-toast';
import type { EngagementControls } from '@/types';
import { resolveMediaUrl } from './mediaUrl';

export type ApiRecord = Record<string, unknown>;

export interface ApiPerson {
  id: string;
  name: string;
  username: string;
  avatar: string;
  verified: boolean;
}

export function asList(value: unknown): ApiRecord[] {
  return Array.isArray(value)
    ? value.filter((v): v is ApiRecord => Boolean(v) && typeof v === 'object')
    : [];
}

/** Returns the first present value among the given keys as a string. */
export function pick(rec: ApiRecord | undefined, ...keys: string[]): string {
  for (const key of keys) {
    const v = rec?.[key];
    if (v !== undefined && v !== null && v !== '') return String(v);
  }
  return '';
}

/** Reads a person whether the API returns the user directly or nested under `user`. */
export function toPerson(raw: ApiRecord): ApiPerson {
  const nested = raw.user ?? raw.fromUser ?? raw.author ?? raw.profile;
  const u = nested && typeof nested === 'object' ? (nested as ApiRecord) : raw;
  const username = pick(u, 'username');
  return {
    id: pick(u, 'id', 'userId', 'user_id'),
    name: pick(u, 'name', 'username') || 'INFLIQ user',
    username,
    avatar: resolveMediaUrl(pick(u, 'avatar', 'avatar_url'), true),
    verified: Boolean(u.isVerified ?? u.is_verified),
  };
}

/** Reads the owner's hide-count and comments-off settings from a post, short or video. */
export function toEngagementControls(raw: ApiRecord | undefined): Required<EngagementControls> {
  return {
    hideLikeCount: Boolean(raw?.hideLikeCount ?? raw?.hide_like_count),
    hideShareCount: Boolean(raw?.hideShareCount ?? raw?.hide_share_count),
    commentsDisabled: Boolean(raw?.commentsDisabled ?? raw?.comments_disabled),
  };
}

export function isCommentsDisabledError(error: unknown): boolean {
  return (error as { data?: { code?: unknown } } | undefined)?.data?.code === 'COMMENTS_DISABLED';
}

export function formatDate(value: string, withTime = false): string {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return '';
  return withTime ? d.toLocaleString() : d.toLocaleDateString();
}

/** Short relative time as in the design ("30 min ago"); older than a week shows the date. */
export function formatTimeAgo(value: unknown, now = Date.now()): string {
  const d = new Date(String(value ?? ''));
  if (!value || Number.isNaN(d.getTime())) return '';
  const minutes = Math.floor((now - d.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return d.toLocaleDateString();
}

/** The caption without the closing hashtags that are already listed under the post. */
export function captionWithoutTags(caption: string, hashtags: string[]): string {
  const listed = new Set(hashtags.map((t) => t.replace(/^#/, '').toLowerCase()));
  let text = caption.trimEnd();
  for (;;) {
    const last = /(?:^|\s)#([^\s#]+)$/.exec(text);
    if (!last || !listed.has(last[1].toLowerCase())) return text;
    text = text.slice(0, last.index).trimEnd();
  }
}

export const NO_CONNECTION_MESSAGE = 'No connection. Please try again.';

/** True when the request never got an answer, so nothing is known to be saved on the server. */
export function isConnectionError(error: unknown): boolean {
  if (error instanceof TypeError) return /fetch|load failed/i.test(error.message);
  const e = error as { status?: unknown; isAxiosError?: boolean; response?: unknown; code?: string } | undefined;
  if (e?.isAxiosError) return !e.response && e.code !== 'ERR_CANCELED';
  return e?.status === 'FETCH_ERROR' || e?.status === 'TIMEOUT_ERROR';
}

/** Status, code and body of a failed request, from either of the app's two API clients. */
export function apiFailure(error: unknown): { status?: unknown; code?: string; data?: ApiRecord } {
  const e = error as
    | { status?: unknown; data?: ApiRecord; response?: { status?: number; data?: ApiRecord } }
    | undefined;
  const data = e?.response?.data ?? e?.data;
  const code = typeof data?.code === 'string' ? data.code : undefined;
  return { status: e?.response?.status ?? e?.status, code, data };
}

export const PRIVATE_ACCOUNT_MESSAGE = 'This account is private';
export const PRIVATE_COMMUNITY_MESSAGE = 'Join this community to see this post';

/** Why a post or its lists could not be shown; an empty string when there was no error. */
export function loadErrorText(error: unknown): string {
  if (!error) return '';
  if (isConnectionError(error)) return NO_CONNECTION_MESSAGE;
  const { status, code } = apiFailure(error);
  if (code === 'PRIVATE_ACCOUNT') return PRIVATE_ACCOUNT_MESSAGE;
  if (code === 'PRIVATE_COMMUNITY') return PRIVATE_COMMUNITY_MESSAGE;
  if (status === 403) return 'You cannot see this post';
  if (status === 404) return 'This post is no longer available';
  return 'Please try again';
}

/** The owner's profile, when a PRIVATE_ACCOUNT answer names one. */
export function privateAccountOwner(error: unknown): ApiPerson | null {
  const { data } = apiFailure(error);
  const raw = [data?.author, data?.owner, data?.user].find((v) => v && typeof v === 'object');
  const person = raw ? toPerson(raw as ApiRecord) : null;
  return person?.id ? person : null;
}

export interface PrivatePost {
  message: string;
  owner: ApiPerson | null;
}

/** What to show when a post is hidden by a private account or community; null for any other error. */
export function privatePostFrom(error: unknown): PrivatePost | null {
  const { code } = apiFailure(error);
  if (code === 'PRIVATE_ACCOUNT') return { message: PRIVATE_ACCOUNT_MESSAGE, owner: privateAccountOwner(error) };
  if (code === 'PRIVATE_COMMUNITY') return { message: PRIVATE_COMMUNITY_MESSAGE, owner: null };
  return null;
}

/** Ids asked for but missing from a metrics answer. An empty answer hides nothing. */
export function leftOutPosts(asked: string[], metrics: object): string[] {
  return Object.keys(metrics).length === 0 ? [] : asked.filter((id) => !(id in metrics));
}

export function errorMessage(error: unknown, fallback: string): string {
  if (isConnectionError(error)) return NO_CONNECTION_MESSAGE;
  const { status, code } = apiFailure(error);
  if (code === 'PRIVATE_ACCOUNT') return PRIVATE_ACCOUNT_MESSAGE;
  if (code === 'PRIVATE_COMMUNITY') return PRIVATE_COMMUNITY_MESSAGE;
  if (status === 503) return 'Please try again';
  if (status === 504) return 'This is taking too long. Check if it worked before trying again.';
  const data = (error as { data?: { message?: unknown; error?: unknown } } | undefined)?.data;
  const msg = data?.message ?? data?.error;
  return typeof msg === 'string' && msg ? msg : fallback;
}

/** Awaits a mutation and reports the real outcome. Resolves to true only on success. */
export async function runAction(
  request: { unwrap: () => Promise<unknown> },
  success: string,
  failure: string
): Promise<boolean> {
  try {
    await request.unwrap();
    if (success) toast.success(success);
    return true;
  } catch (error) {
    toast.error(errorMessage(error, failure));
    return false;
  }
}

/** For a change the screen already shows: puts the old value back and says why when it is not saved. */
export async function runOrUndo(
  request: { unwrap: () => Promise<unknown> },
  undo: () => void,
  failure: string,
  success = ''
): Promise<void> {
  if (!(await runAction(request, success, failure))) undo();
}

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** Converts stored HTML to readable text; never injects markup into the page. */
export function toPlainText(content: string): string {
  if (!/<[a-z][\s\S]*>/i.test(content)) return content;
  const spaced = content.replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, '$&\n');
  return (new DOMParser().parseFromString(spaced, 'text/html').body.textContent ?? '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
