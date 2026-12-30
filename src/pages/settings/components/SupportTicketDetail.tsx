/**
 * @module pages/settings/components/SupportTicketDetail.tsx
 * Latest state of one support ticket, including the support reply.
 */
import { useGetSupportTicketByIdQuery } from '@/services/api';
import { formatDate, pick, type ApiRecord } from '@/utils/apiShapes';
import { ListStatus } from '@/components/common/ui';

export function SupportTicketDetail({ id }: { id: string }) {
  const { data, isLoading, isError } = useGetSupportTicketByIdQuery(id, { refetchOnMountOrArgChange: true });
  const ticket = data?.ticket as ApiRecord | undefined;
  const replied = formatDate(pick(ticket, 'replied_at', 'repliedAt'), true);
  const reply = pick(ticket, 'admin_reply', 'adminReply');
  return (
    <div className="mt-2 space-y-1 border-t border-black/5 pt-2 text-slate-600 dark:border-white/10 dark:text-slate-300">
      <ListStatus loading={isLoading} error={isError} empty={!ticket} emptyText="This request is unavailable." />
      {ticket && (
        <>
          <p>Category: {pick(ticket, 'category') || 'General'}</p>
          <p>Sent: {formatDate(pick(ticket, 'created_at', 'createdAt'), true)}</p>
          <p>{reply ? `Reply${replied ? ` (${replied})` : ''}: ${reply}` : 'No reply from support yet.'}</p>
        </>
      )}
    </div>
  );
}
