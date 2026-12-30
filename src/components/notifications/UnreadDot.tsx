/**
 * @module components/notifications/UnreadDot.tsx
 * Bell indicator shown only when the account has unread notifications.
 */
import { useGetNotificationsUnreadCountQuery } from '@/services/api';
import { useAppSelector } from '@/store/hooks';

export function UnreadDot({ className }: { className: string }) {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { data } = useGetNotificationsUnreadCountQuery(undefined, { skip: !isAuthenticated });
  if (!data?.unreadCount) return null;
  return <span className={`${className} h-2 w-2 rounded-full bg-[#ff049f]`} />;
}
