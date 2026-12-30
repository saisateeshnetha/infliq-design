/**
 * @module layouts/components/NotificationsPopover.tsx
 * Shared application shell and layout component (NotificationsPopover).
 */
import { FIGMA_ICONS } from '@/constants/media';
import type { NotificationItem } from '@/types';
import { NOTIFICATION_GROUPS } from '@/hooks/controllers/useMessagingController';
import { NotificationRow } from '@/components/notifications/NotificationRow';
import { FigmaIcon } from '@/components/common/FigmaIcon';

interface NotificationsPopoverProps {
  notifications: NotificationItem[];
  unreadCount?: number;
  onAccept: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onOpenProfile?: (userId: string, name?: string) => void;
  onOpenPost?: (postId: string) => void;
  onViewAll: () => void;
  onClose: () => void;
}

export function NotificationsPopover({
  notifications,
  unreadCount,
  onAccept,
  onMarkRead,
  onMarkAllRead,
  onOpenProfile,
  onOpenPost,
  onViewAll,
  onClose,
}: NotificationsPopoverProps) {
  const recent = notifications.filter((n) => !n.own).slice(0, 15);
  const badgeCount = unreadCount ?? notifications.filter((n) => n.isRead === false).length;

  return (
    <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-[54px] z-50 w-[min(332px,calc(100vw-24px))] overflow-hidden rounded-[20px] bg-white shadow-[0_8px_32px_rgba(0,0,0,0.22)] dark:border dark:border-white/10 dark:bg-[#111827]">
      <div className="flex items-center justify-between border-b border-black/10 px-5 py-4 dark:border-white/10">
        <div className="flex items-center gap-2">
          <h3 className="text-[16px] font-bold text-black dark:text-white">Notifications</h3>
          {badgeCount > 0 && (
            <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#ff049f] px-1.5 text-[11px] font-bold text-white">
              {String(badgeCount).padStart(2, '0')}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {onMarkAllRead && badgeCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="rounded-full px-2 py-1 text-[11px] font-semibold text-[#5f03ff] hover:bg-[#f2eefd] dark:text-[#b794ff] dark:hover:bg-[#5f03ff]/20 cursor-pointer"
            >
              Mark all read
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="rounded-lg p-1 text-slate-500 transition hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.closeDuotone} mode="mask" className="h-[18px] w-[18px] text-[#344054] dark:text-slate-300" />
          </button>
        </div>
      </div>

      <div className="max-h-[420px] space-y-4 overflow-y-auto px-5 py-3.5">
        {recent.length === 0 && (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No notifications yet
          </p>
        )}
        {NOTIFICATION_GROUPS.map((group) => {
          const items = recent.filter((n) => n.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group}>
              <div className="mb-2 flex justify-center">
                <h4 className="rounded-full bg-[#f2f2f4] px-3 py-0.5 text-[11px] font-medium text-[#666666] dark:bg-white/10 dark:text-slate-300">
                  {group}
                </h4>
              </div>
              {items.map((n) => (
                <NotificationRow
                  key={n.id}
                  item={n}
                  compact
                  onAccept={onAccept}
                  onMarkRead={onMarkRead}
                  onOpenProfile={(id, name) => {
                    onClose();
                    onOpenProfile?.(id, name);
                  }}
                  onOpenPost={(postId) => {
                    onClose();
                    onOpenPost?.(postId);
                  }}
                />
              ))}
            </section>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onViewAll}
        className="w-full border-t border-black/10 py-3.5 text-center text-[13.5px] font-medium text-[#4a4a4a] transition hover:bg-black/5 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 cursor-pointer"
      >
        View all
      </button>
    </div>
  );
}
