/**
 * @module hooks/controllers/useMessagingController.ts
 * Controller hook managing Messaging state, live notifications/requests, and chat actions.
 */
import { useCallback, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useNotificationStream } from '@/hooks/useNotificationStream';
import { runAction, formatTimeAgo } from '@/utils/apiShapes';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import {
  useDeleteNotificationMutation,
  useGetEngagementActivityQuery,
  useGetIncomingRequestsQuery,
  useGetNotificationsQuery,
  useGetNotificationsUnreadCountQuery,
  useGetSecuritySettingsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useRespondNotificationMutation,
} from '@/services/api';
import {
  registerFcmDeviceWithBackend,
  subscribeFirebaseForegroundMessages,
} from '@/services/notificationsService';
import { chatMessageSchema, validateWithSchema } from '@/schemas/validationSchemas';
import { notifyComingSoon } from '@/utils/comingSoon';
import { emitChatMessage, isRealtimeEnabled } from '@/services/realtimeChatService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  acceptNotification,
  appendChatMessage,
  ensureChatThread,
  setActiveChatId,
  setChatSearch,
  setInVideoCall,
  setMessageDraft,
  setMobileThreadOpen,
  toggleCallMuted,
} from '@/store/slices/messagingSlice';
import type { NotificationItem } from '@/types';

export const NOTIFICATION_GROUPS = ['Today', 'Yesterday', 'Earlier'] as const;

export function groupForDate(date: Date, now = new Date()): NotificationItem['group'] {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (date.getTime() >= todayStart.getTime()) return 'Today';
  const yesterdayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return date.getTime() >= yesterdayStart.getTime() ? 'Yesterday' : 'Earlier';
}

/** Date fields for entries built from the account's own history, which have no unread state. */
function historyFields(raw: unknown) {
  const date = raw ? new Date(String(raw)) : new Date();
  return {
    group: groupForDate(date),
    createdAt: date.getTime(),
    time: raw ? formatTimeAgo(raw) : 'Today',
    isRead: true,
  };
}

/** The post a like, comment, comment_like or reply notification points at. */
export function notificationPostId(n: Record<string, unknown>): string | undefined {
  const data = (n.data as Record<string, unknown> | null | undefined) ?? {};
  const target = n.targetType === 'post' ? n.targetId : undefined;
  return String(data.postId || target || '') || undefined;
}

function mapApiNotification(raw: unknown): NotificationItem {
  const n = raw as Record<string, unknown>;
  const actor = (n.actor as Record<string, unknown> | undefined) ?? {};
  const createdRaw = n.createdAt || n.created_at;
  const createdDate = createdRaw ? new Date(String(createdRaw)) : new Date();
  const typeStr = String(n.type || '');
  return {
    id: String(n.id || ''),
    group: groupForDate(createdDate),
    createdAt: createdDate.getTime(),
    fromApi: true,
    actorId: String(actor.id || '') || undefined,
    actorUsername: String(actor.username || '') || undefined,
    postId: notificationPostId(n),
    type: typeStr.includes('request') ? 'request' : 'activity',
    name: String(actor.name || actor.username || n.title || 'INFLIQ'),
    text: String(n.body || n.title || 'New activity'),
    time: createdRaw ? formatTimeAgo(createdRaw) : 'Just now',
    avatar: resolveMediaUrl(String(actor.avatar || ''), true),
    isRead: Boolean(n.isRead ?? n.is_read ?? false),
  };
}

export function useMessagingController() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  useNotificationStream(isAuthenticated ? accessToken : null);
  const {
    chats,
    activeChatId,
    chatSearch,
    messageDraft,
    mobileThreadOpen,
    inVideoCall,
    callMuted,
    notifications,
  } = useAppSelector((s) => s.messaging);

  const { data: notificationsData, refetch: refetchNotifications } = useGetNotificationsQuery(
    { limit: 30, offset: 0, unreadOnly: false },
    { skip: !isAuthenticated }
  );
  const { data: unreadCountData } = useGetNotificationsUnreadCountQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: incomingReqData } = useGetIncomingRequestsQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: activityData } = useGetEngagementActivityQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: securityData } = useGetSecuritySettingsQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [respondNotifMutation] = useRespondNotificationMutation();
  const [markReadMutation] = useMarkNotificationReadMutation();
  const [markAllReadMutation] = useMarkAllNotificationsReadMutation();
  const [deleteNotifMutation] = useDeleteNotificationMutation();

  useEffect(() => {
    if (!isAuthenticated) return;
    void registerFcmDeviceWithBackend();
    let unsub: (() => void) | null = null;
    void subscribeFirebaseForegroundMessages((payload) => {
      const title = payload.notification?.title || 'New notification';
      const body = payload.notification?.body;
      toast(body ? `${title}: ${body}` : title, { icon: '🔔' });
      void refetchNotifications();
    }).then((fn) => {
      unsub = fn;
    });
    return () => {
      unsub?.();
    };
  }, [isAuthenticated, refetchNotifications]);

  const mergedNotifications = useMemo(() => {
    const apiNotifications: NotificationItem[] = (
      Array.isArray(notificationsData?.notifications) ? notificationsData.notifications : []
    ).map(mapApiNotification);

    const reqItems: NotificationItem[] = (
      Array.isArray(incomingReqData?.requests) ? incomingReqData.requests : []
    ).map((r) => {
      const item = r as Record<string, unknown>;
      const from = (item.fromUser as Record<string, unknown> | undefined) ?? item;
      return {
        id: String(item.id || item.requestId || ''),
        ...historyFields(item.createdAt || item.created_at),
        actorId: String(from.id || '') || undefined,
        actorUsername: String(from.username || '') || undefined,
        name: String(from.name || from.username || 'User'),
        text: 'wants to follow you',
        avatar: resolveMediaUrl(String(from.avatar || ''), true),
        type: 'request',
      };
    });

    const act = (activityData?.activity ?? {}) as Record<string, unknown[]>;
    const actEntries: NotificationItem[] = [
      ...(Array.isArray(act.recentLikes) ? act.recentLikes : []).map((x, i) => {
        const obj = x as Record<string, unknown>;
        return {
          id: `like-${obj.id || obj.post_id || i}`,
          ...historyFields(obj.created_at),
          name: 'Activity',
          text: obj.caption ? `You liked: ${String(obj.caption)}` : 'You liked a post',
          own: true,
          postId: String(obj.post_id ?? obj.postId ?? obj.id ?? '') || undefined,
          avatar: resolveMediaUrl('', true),
          type: 'activity' as const,
        };
      }),
      ...(Array.isArray(act.recentComments) ? act.recentComments : []).map((x, i) => {
        const obj = x as Record<string, unknown>;
        return {
          id: `comment-${obj.id || i}`,
          ...historyFields(obj.created_at),
          name: 'Comment',
          text: obj.body || obj.text ? `You commented: ${String(obj.body || obj.text)}` : 'You commented on a post',
          own: true,
          postId: String(obj.post_id ?? obj.postId ?? '') || undefined,
          avatar: resolveMediaUrl('', true),
          type: 'activity' as const,
        };
      }),
    ];

    const sec = securityData?.security as { loginAlertsEnabled?: boolean } | undefined;
    const secSessions = Array.isArray(securityData?.sessions)
      ? (securityData.sessions as Array<Record<string, unknown>>)
      : [];
    const loginAlertEntries: NotificationItem[] =
      sec?.loginAlertsEnabled !== false
        ? secSessions.slice(0, 5).map((s, i) => ({
            id: `login-alert-${s.id || i}`,
            ...historyFields(s.created_at ?? s.last_active_at),
            name: 'Login Alert',
            text: `Signed in from ${String(s.device_name || 'Web browser')}${s.ip_address ? ` (${String(s.ip_address).replace(/^::ffff:/i, '')})` : ''}`,
            avatar: resolveMediaUrl('', true),
            type: 'activity' as const,
          }))
        : [];

    const combined = [...apiNotifications, ...reqItems, ...loginAlertEntries, ...actEntries];
    const unique: NotificationItem[] = [];
    const seenIds = new Set<string>();
    for (const item of [...combined, ...notifications]) {
      if (item.id && seenIds.has(item.id)) continue;
      if (item.id) seenIds.add(item.id);
      unique.push(item);
    }
    return unique.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }, [activityData, incomingReqData, notifications, notificationsData, securityData]);

  const unreadNotificationsCount = useMemo(() => {
    if (typeof unreadCountData?.unreadCount === 'number') return unreadCountData.unreadCount;
    if (typeof notificationsData?.unreadCount === 'number') return notificationsData.unreadCount;
    return mergedNotifications.filter((n) => n.isRead === false).length;
  }, [mergedNotifications, notificationsData, unreadCountData]);

  const filteredChats = useMemo(() => {
    if (!chatSearch.trim()) return chats;
    return chats.filter((c) => c.name.toLowerCase().includes(chatSearch.trim().toLowerCase()));
  }, [chatSearch, chats]);

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  const sendMessage = useCallback(() => {
    const check = validateWithSchema(chatMessageSchema, { text: messageDraft });
    if (!check.success) return;
    dispatch(appendChatMessage({ chatId: activeChatId, text: check.data.text }));
    if (isRealtimeEnabled()) {
      emitChatMessage(activeChatId, check.data.text);
    } else {
      notifyComingSoon('Real-time chat sync');
    }
  }, [activeChatId, dispatch, messageDraft]);

  const handleAcceptNotification = useCallback(
    (id: string) => {
      void runAction(
        respondNotifMutation({ notificationId: id, accept: true }),
        '',
        'Could not accept this request'
      ).then((ok) => {
        if (ok) dispatch(acceptNotification(id));
      });
    },
    [dispatch, respondNotifMutation]
  );

  return {
    chats: filteredChats,
    allChats: chats,
    activeChat,
    activeChatId,
    setActiveChatId: (id: string) => dispatch(setActiveChatId(id)),
    openChatWithUser: (user: { id: string; name: string; avatar?: string }) =>
      dispatch(ensureChatThread(user)),
    chatSearch,
    setChatSearch: (val: string) => dispatch(setChatSearch(val)),
    messageDraft,
    setMessageDraft: (val: string | ((prev: string) => string)) => {
      if (typeof val === 'function') {
        dispatch(setMessageDraft(val(messageDraft)));
      } else {
        dispatch(setMessageDraft(val));
      }
    },
    sendMessage,
    mobileThreadOpen,
    setMobileThreadOpen: (open: boolean) => dispatch(setMobileThreadOpen(open)),
    inVideoCall,
    setInVideoCall: (open: boolean) => dispatch(setInVideoCall(open)),
    callMuted,
    toggleCallMuted: () => dispatch(toggleCallMuted()),
    notifications: mergedNotifications,
    unreadNotificationsCount,
    acceptNotification: handleAcceptNotification,
    markNotificationRead: (id: string) =>
      void runAction(markReadMutation(id), '', 'Could not mark as read'),
    markAllNotificationsRead: () =>
      void runAction(markAllReadMutation(), 'All notifications marked as read', 'Could not mark all as read'),
    deleteNotification: (id: string) =>
      void runAction(deleteNotifMutation(id), 'Notification deleted', 'Could not delete notification'),
  };
}
