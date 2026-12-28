/**
 * @module views/messaging/NotificationsAllView.tsx
 * Real-time messaging, notifications, and video call view component (NotificationsAllView).
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCheck, Trash2, X } from 'lucide-react';
import type { NotificationItem } from '../../types';
import { EmptyState } from '../components/common';

interface NotificationsAllViewProps {
  notifications: NotificationItem[];
  unreadCount?: number;
  onAccept: (id: string) => void;
  onDecline?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onDeleteNotification?: (id: string) => void;
  onOpenProfile?: (userId: string, name?: string) => void;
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
  onBack,
}: NotificationsAllViewProps) {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [filterTab, setFilterTab] = useState<'all' | 'requests' | 'activity'>(
    initialTab === 'requests' ? 'requests' : initialTab === 'activity' ? 'activity' : 'all'
  );
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  const activeList = notifications.filter((n) => !dismissedIds[n.id]);
  const visible =
    filterTab === 'requests'
      ? activeList.filter((n) => n.type === 'request')
      : filterTab === 'activity'
        ? activeList.filter((n) => n.type !== 'request')
        : activeList;
  const today = visible.filter((n) => n.group === 'Today');
  const yesterday = visible.filter((n) => n.group === 'Yesterday');

  return (
    <div className="mx-auto w-full max-w-[780px] px-4 py-5 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black/10 dark:border-white/15 dark:bg-[#1e1d30] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-xl font-bold text-black dark:text-white">Notifications</h1>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#ff0379] px-2 text-xs font-bold text-white">
            {String(unreadCount ?? activeList.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onMarkAllRead && (unreadCount ?? activeList.filter((n) => !n.isRead).length) > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#5f03ff]/30 bg-[#f2eefd] px-3 py-1.5 text-xs font-semibold text-[#5f03ff] transition hover:bg-[#e5dcff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff] dark:hover:bg-[#5f03ff]/30 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all as read
            </button>
          )}
          <div className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white p-1 dark:border-white/15 dark:bg-[#1e1d30]">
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

      <div className="space-y-6 rounded-3xl border border-black/5 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#1e1d30]">
        {visible.length === 0 && (
          <EmptyState
            title="No notifications"
            description="New follow requests, likes, and comments will appear here."
          />
        )}
        {today.length > 0 && (
        <div>
          <div className="mb-3 flex justify-center">
            <span className="rounded-full bg-slate-100 px-3.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
              Today
            </span>
          </div>
          <div className="divide-y divide-black/5 dark:divide-white/10">
            {today.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.isRead) onMarkRead?.(n.id);
                }}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile?.(n.id, n.name)}
                  className="flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
                >
                  <img src={n.avatar} alt={n.name} className="h-11 w-11 rounded-full object-cover" />
                  <div>
                    <p className="text-sm font-semibold text-black dark:text-white">
                      {n.name} <span className="font-normal text-slate-400">{n.time}</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{n.text}</p>
                  </div>
                </button>
                {n.type === 'request' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAccept(n.id);
                      }}
                      aria-label="Accept request"
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                        n.accepted
                          ? 'border-[#5f03ff] bg-[#5f03ff] text-white'
                          : 'border-slate-300 text-slate-500 hover:border-[#5f03ff] dark:border-slate-600'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    {!n.accepted && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDismissedIds((d) => ({ ...d, [n.id]: true }));
                          onDecline?.(n.id);
                        }}
                        aria-label="Decline request"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition hover:border-rose-500 hover:text-rose-500 dark:border-slate-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#5f03ff]" />}
                    {onDeleteNotification && !n.id.startsWith('like-') && !n.id.startsWith('comment-') && !n.id.startsWith('login-alert-') && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDismissedIds((d) => ({ ...d, [n.id]: true }));
                          onDeleteNotification(n.id);
                        }}
                        aria-label="Delete notification"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        )}

        <div>
          <div className="mb-3 flex justify-center">
            <span className="rounded-full bg-slate-100 px-3.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
              Yesterday
            </span>
          </div>
          <div className="divide-y divide-black/5 dark:divide-white/10">
            {yesterday.map((n) => (
              <div key={n.id} className="flex items-center gap-3 py-3.5">
                <img src={n.avatar} alt={n.name} className="h-11 w-11 rounded-full object-cover" />
                <div>
                  <p className="text-sm font-semibold text-black dark:text-white">{n.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{n.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
