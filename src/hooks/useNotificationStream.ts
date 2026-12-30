/**
 * @module hooks/useNotificationStream.ts
 * Keeps notification queries fresh from the /api/notifications/stream SSE channel.
 */
import { useEffect } from 'react';
import { API_ENDPOINTS } from '@/services/api/endpoints';
import { ENV } from '@/config/env';
import { baseApi } from '@/services/api/baseApi';
import { useAppDispatch } from '@/store/hooks';

const MIN_RETRY_MS = 5_000;
const MAX_RETRY_MS = 60_000;

/** Extracts the unread count from one SSE event block, or null when it has none. */
export function parseUnreadCount(block: string): number | null {
  const data = block
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())
    .join('\n');
  if (!data) return null;
  try {
    const parsed = JSON.parse(data) as { unreadCount?: unknown; count?: unknown };
    const count = parsed.unreadCount ?? parsed.count;
    return typeof count === 'number' ? count : null;
  } catch {
    return null;
  }
}

/**
 * Uses fetch rather than EventSource so the access token travels in a header, not the URL.
 */
export function useNotificationStream(accessToken: string | null) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!accessToken || ENV.useMockApi) return;
    const controller = new AbortController();
    let retryMs = MIN_RETRY_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastCount: number | null = null;

    const connect = async () => {
      try {
        const res = await fetch(`${ENV.apiBaseUrl}${API_ENDPOINTS.NOTIFICATIONS.STREAM}`, {
          headers: { Authorization: `Bearer ${accessToken}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        });
        // Client errors will not fix themselves; a refreshed token re-runs this effect.
        if (res.status >= 400 && res.status < 500) return;
        if (res.ok && res.body) {
          retryMs = MIN_RETRY_MS;
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split(/\r?\n\r?\n/);
            buffer = blocks.pop() ?? '';
            for (const block of blocks) {
              const count = parseUnreadCount(block);
              if (count === null) continue;
              if (lastCount !== null && count !== lastCount) {
                dispatch(baseApi.util.invalidateTags(['Notifications']));
              }
              lastCount = count;
            }
          }
        }
      } catch {
        // Network drop or abort; retried below unless unmounted.
      }
      if (controller.signal.aborted) return;
      timer = setTimeout(() => void connect(), retryMs);
      retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
    };

    void connect();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [accessToken, dispatch]);
}
