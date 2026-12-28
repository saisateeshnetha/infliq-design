/**
 * @module controllers/useMessagingController.ts
 * Controller hook managing Messaging state, live notifications/requests, and chat actions.
 */
import { useCallback, useMemo } from 'react';
import { resolveMediaUrl } from '../lib/mediaUrl';
import {
  useGetEngagementActivityQuery,
  useGetIncomingRequestsQuery,
  useRespondNotificationMutation,
} from '../services/infliqApi';
import { chatMessageSchema, validateWithSchema } from '../schemas/validationSchemas';
import { emitChatMessage } from '../services/realtimeChatService';
import { useAppDispatch, useAppSelector } from '../store/hooks';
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
} from '../store/slices/messagingSlice';
import type { NotificationItem } from '../types';

export function useMessagingController() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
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

  const { data: incomingReqData } = useGetIncomingRequestsQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: activityData } = useGetEngagementActivityQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [respondNotifMutation] = useRespondNotificationMutation();

  const mergedNotifications = useMemo(() => {
    const reqItems: NotificationItem[] = (
      Array.isArray(incomingReqData?.requests) ? incomingReqData.requests : []
    ).map((r) => {
      const item = r as Record<string, unknown>;
      const from = (item.fromUser as Record<string, unknown> | undefined) ?? item;
      return {
        id: String(item.id || item.requestId || ''),
        group: 'Today',
        name: String(from.name || from.username || 'User'),
        text: 'wants to follow you',
        time: 'Just now',
        avatar: resolveMediaUrl(String(from.avatar || ''), true),
        type: 'request',
      };
    });

    const act = (activityData?.activity ?? {}) as Record<string, unknown[]>;
    const actEntries: NotificationItem[] = [
      ...(Array.isArray(act.recentLikes) ? act.recentLikes : []).map((x, i) => {
        const obj = x as Record<string, unknown>;
        return {
          id: `like-${obj.id || i}`,
          group: 'Today' as const,
          name: 'Activity',
          text: String(obj.caption || 'You liked a post'),
          time: obj.created_at ? new Date(String(obj.created_at)).toLocaleDateString() : 'Today',
          avatar: resolveMediaUrl('', true),
          type: 'activity' as const,
        };
      }),
      ...(Array.isArray(act.recentComments) ? act.recentComments : []).map((x, i) => {
        const obj = x as Record<string, unknown>;
        return {
          id: `comment-${obj.id || i}`,
          group: 'Today' as const,
          name: 'Comment',
          text: String(obj.text || 'You commented on a post'),
          time: obj.created_at ? new Date(String(obj.created_at)).toLocaleDateString() : 'Today',
          avatar: resolveMediaUrl('', true),
          type: 'activity' as const,
        };
      }),
    ];

    const combined = [...reqItems, ...actEntries];
    const unique: NotificationItem[] = [];
    const seenIds = new Set<string>();
    const seenSignatures = new Set<string>();
    for (const item of [...combined, ...notifications]) {
      const sig = `${item.name}:${item.text}`;
      if ((item.id && seenIds.has(item.id)) || seenSignatures.has(sig)) continue;
      if (item.id) seenIds.add(item.id);
      seenSignatures.add(sig);
      unique.push(item);
    }
    return unique;
  }, [activityData, incomingReqData, notifications]);

  const filteredChats = useMemo(() => {
    if (!chatSearch.trim()) return chats;
    return chats.filter((c) => c.name.toLowerCase().includes(chatSearch.trim().toLowerCase()));
  }, [chatSearch, chats]);

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  const sendMessage = useCallback(() => {
    const check = validateWithSchema(chatMessageSchema, { text: messageDraft });
    if (!check.success) return;
    dispatch(appendChatMessage({ chatId: activeChatId, text: check.data.text }));
    emitChatMessage(activeChatId, check.data.text);
  }, [activeChatId, dispatch, messageDraft]);

  const handleAcceptNotification = useCallback(
    (id: string) => {
      dispatch(acceptNotification(id));
      void respondNotifMutation({ notificationId: id, accept: true });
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
    acceptNotification: handleAcceptNotification,
  };
}
