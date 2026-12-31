/**
 * @module components/notifications/NotificationRow.tsx
 * Single notification entry with accept/decline, mark-as-read, and delete actions.
 */
import { Bell, Check, CheckCheck, ShieldCheck, Trash2, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import type { NotificationItem } from '@/types';

interface NotificationRowProps {
  item: NotificationItem;
  compact?: boolean;
  onAccept: (id: string) => void;
  onDecline?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpenProfile?: (userId: string, name?: string) => void;
  onOpenPost?: (postId: string) => void;
}

const ICON_BTN =
  'inline-flex h-8 w-8 max-md:h-9 max-md:w-9 shrink-0 items-center justify-center rounded-full transition cursor-pointer';

export function NotificationRow({
  item,
  compact = false,
  onAccept,
  onDecline,
  onMarkRead,
  onDelete,
  onOpenProfile,
  onOpenPost,
}: NotificationRowProps) {
  const isRequest = item.type === 'request';
  const isUnread = !isRequest && item.isRead === false;
  const isSystem = !item.actorId && !isRequest && item.avatar === defaultAvatar;
  const SystemIcon = /login|security|password|sign/i.test(item.name) ? ShieldCheck : Bell;
  const markRead = () => {
    if (isUnread) onMarkRead?.(item.id);
  };

  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? 'py-1.5' : 'py-3.5 max-md:min-h-[85px] max-md:py-3'}`}>
      <button
        type="button"
        onClick={() => {
          markRead();
          if (item.postId && onOpenPost) onOpenPost(item.postId);
          else if (item.actorId) onOpenProfile?.(item.actorId, item.actorUsername || item.name);
        }}
        className="flex min-w-0 flex-1 items-center gap-3 max-md:gap-[18px] text-left hover:opacity-80 cursor-pointer"
      >
        {isSystem ? (
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#a78bfa] ${compact ? 'h-9 w-9' : 'h-11 w-11 max-md:h-14 max-md:w-14'}`}
          >
            <SystemIcon className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
          </span>
        ) : (
          <img
            src={item.avatar}
            alt=""
            className={`shrink-0 rounded-full object-cover ${compact ? 'h-9 w-9' : 'h-11 w-11 max-md:h-14 max-md:w-14'}`}
          />
        )}
        <span className="min-w-0">
          <span
            className={`block truncate text-black dark:text-white ${
              compact ? 'text-sm' : 'text-sm max-md:text-[17px]'
            } ${
              isUnread ? 'font-bold' : 'font-semibold'
            }`}
          >
            {item.name} <span className="font-normal text-slate-400">{item.time}</span>
          </span>
          <span
            className={`block text-slate-500 dark:text-slate-400 ${
              compact ? 'truncate text-xs' : 'truncate text-xs max-md:text-[15px] max-md:whitespace-normal'
            }`}>
            {item.text}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1.5">
        {isRequest && (
          <>
            <button
              type="button"
              onClick={() => onAccept(item.id)}
              aria-label={item.accepted ? 'Accepted' : 'Accept request'}
              className={`${ICON_BTN} border ${
                item.accepted
                  ? 'border-[#5f03ff] bg-[#5f03ff] text-white'
                  : 'border-slate-300 text-slate-500 hover:border-[#5f03ff] max-md:border-transparent max-md:bg-[#c4c4c4] max-md:text-white dark:border-slate-600 max-md:dark:bg-slate-600'
              }`}
            >
              <Check className="h-4 w-4" />
            </button>
            {!item.accepted && onDecline && (
              <button
                type="button"
                onClick={() => onDecline(item.id)}
                aria-label="Decline request"
                className={`${ICON_BTN} border border-slate-300 text-slate-500 hover:border-rose-500 hover:text-rose-500 dark:border-slate-600`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </>
        )}
        {isUnread && (
          <>
            <span aria-label="Unread" className="h-2 w-2 rounded-full bg-[#5f03ff]" />
            {onMarkRead && (
              <button
                type="button"
                onClick={markRead}
                aria-label="Mark as read"
                title="Mark as read"
                className={`${ICON_BTN} text-[#5f03ff] hover:bg-[#f2eefd] dark:text-[#b794ff] dark:hover:bg-[#5f03ff]/20`}
              >
                <CheckCheck className="h-4 w-4" />
              </button>
            )}
          </>
        )}
        {!isRequest && item.fromApi && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            aria-label="Delete notification"
            className={`${ICON_BTN} text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
