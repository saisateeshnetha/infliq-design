/**
 * @module pages/messaging/NotificationsAllView.tsx
 * Real-time messaging, notifications, and video call view component (NotificationsAllView).
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ListFilter, CheckCheck } from 'lucide-react';
import type { NotificationItem } from '@/types';
import { EmptyState } from '@/components/common';
import { PHONE_BAR_BUTTON, PhoneTopBar } from '@/components/common/PhoneTopBar';
import { NOTIFICATION_GROUPS } from '@/hooks/controllers/useMessagingController';
import { NotificationRow } from '@/components/notifications/NotificationRow';

interface NotificationsAllViewProps {
  notifications: NotificationItem[];
  unreadCount?: number;
  onAccept: (id: string) => void;
  onDecline?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onDeleteNotification?: (id: string) => void;
  onOpenProfile?: (userId: string, name?: string) => void;
  onOpenPost?: (postId: string) => void;
  onBack: () => void;
}

export function NotificationsAllView({
  notifications,
  unreadCount,
  onAccept,
  onDecline,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onOpenProfile,
  onOpenPost,
  onBack,
}: NotificationsAllViewProps) {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [filterTab, setFilterTab] = useState<'all' | 'requests' | 'activity'>(
    initialTab === 'requests' ? 'requests' : initialTab === 'activity' ? 'activity' : 'all'
  );
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  /** On a phone the filter buttons open from the top bar. */
  const [filterOpen, setFilterOpen] = useState(filterTab !== 'all');
  const activeList = notifications.filter((n) => !dismissedIds[n.id]);
  const visible =
    filterTab === 'requests'
      ? activeList.filter((n) => n.type === 'request')
      : filterTab === 'activity'
        ? activeList.filter((n) => n.type !== 'request')
        : activeList.filter((n) => !n.own);

  const unread = unreadCount ?? activeList.filter((n) => n.isRead === false).length;

  return (
    <>
    <PhoneTopBar
      title="Notifications"
      onBack={onBack}
      action={
        <button
          type="button"
          onClick={() => setFilterOpen((o) => !o)}
          aria-label="Filter notifications"
          aria-expanded={filterOpen}
          className={PHONE_BAR_BUTTON}
        >
          <ListFilter className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ff0379] px-1.5 text-[11px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      }
    />
    <div className="max-md:mx-auto max-md:w-full max-md:px-[23px] max-md:py-4 md:fixed md:inset-0 md:z-[45] md:overflow-y-auto md:bg-[#efefef] md:bg-linear-to-b md:from-[#efefef] md:to-white md:to-[264px] md:px-[22px] md:pt-6 md:pb-[22px] md:dark:bg-[#0b0f1a] md:dark:bg-none">
      <div className="mx-auto max-w-[1684px]">
      <div
        className={`mb-4 flex flex-wrap items-center justify-between gap-3 max-md:justify-center md:mb-[22px] md:min-h-[43px] ${
          filterOpen ? '' : 'max-md:hidden'
        }`}
      >
        <div className="hidden items-center gap-[22px] md:flex">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-white border border-[#e5e5e5] dark:border-white/15 dark:bg-[#111827] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-[20px] leading-6 font-medium text-[#3e3e3e] dark:text-white">Notifications</h1>
          {unread > 0 && (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#ff0379] px-2 text-xs font-bold text-white">
              {String(unread).padStart(2, '0')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 max-md:justify-center">
          {onMarkAllRead && unread > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#5f03ff]/30 bg-[#f2eefd] px-3 py-1.5 text-xs font-semibold text-[#5f03ff] transition hover:bg-[#e5dcff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff] dark:hover:bg-[#5f03ff]/30 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all as read
            </button>
          )}
          <div className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white p-1 dark:border-white/15 dark:bg-[#111827]">
          {(['all', 'requests', 'activity'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterTab(tab)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                filterTab === tab
                  ? 'bg-[#5f03ff] text-white'
                  : 'text-slate-600 hover:text-black dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        </div>
      </div>

      <div className="space-y-6 md:min-h-[calc(100dvh-111px)] md:rounded-[12px] md:border md:border-[#eaecf0] md:bg-white md:px-6 md:py-5 md:shadow-xs md:dark:border-white/10 md:dark:bg-[#111827]">
        {visible.length === 0 && (
          <EmptyState
            title="No notifications"
            description="New follow requests, likes, and comments will appear here."
          />
        )}
        {NOTIFICATION_GROUPS.map((group) => {
          const items = visible.filter((n) => n.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group}>
              <div className="mb-3 flex justify-center">
                <h2 className="rounded-full bg-slate-100 px-3.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                  {group}
                </h2>
              </div>
              <div className="divide-y divide-black/5 dark:divide-white/10">
                {items.map((n) => (
                  <NotificationRow
                    key={n.id}
                    item={n}
                    onAccept={onAccept}
                    onDecline={(id) => {
                      setDismissedIds((d) => ({ ...d, [id]: true }));
                      onDecline?.(id);
                    }}
                    onMarkRead={onMarkRead}
                    onDelete={onDeleteNotification}
                    onOpenProfile={onOpenProfile}
                    onOpenPost={onOpenPost}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      </div>
    </div>
    </>
  );
}
