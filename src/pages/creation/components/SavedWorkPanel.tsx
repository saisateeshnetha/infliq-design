/**
 * @module pages/creation/components/SavedWorkPanel.tsx
 * Saved drafts and scheduled posts shown before starting a new post.
 */
import {
  useDeleteDraftMutation,
  useDeleteScheduledPostMutation,
  useGetDraftsQuery,
  useGetScheduledPostsQuery,
} from '@/services/api';
import { asList, formatDate, pick, runAction, type ApiRecord } from '@/utils/apiShapes';
import { SMALL_BTN } from '@/components/common/ui';

export function SavedWorkPanel({ onOpenDraft }: { onOpenDraft: (draft: ApiRecord) => void }) {
  const drafts = asList(useGetDraftsQuery().data?.drafts);
  const scheduled = asList(useGetScheduledPostsQuery().data?.posts);
  const [deleteDraft] = useDeleteDraftMutation();
  const [deleteScheduled] = useDeleteScheduledPostMutation();
  if (drafts.length === 0 && scheduled.length === 0) return null;

  const label = (r: ApiRecord) => pick(r, 'caption', 'title') || 'Untitled post';

  return (
    <div className="w-full max-w-[563px] space-y-5 rounded-[24px] bg-white p-5 text-sm shadow-xs dark:bg-[#111827]">
      {drafts.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">Drafts · {drafts.length}</h2>
          {drafts.map((d) => (
            <div key={pick(d, 'id')} className="flex items-center gap-2 py-1.5">
              <span className="min-w-0 flex-1 truncate">{label(d)}</span>
              <button type="button" onClick={() => onOpenDraft(d)} className={SMALL_BTN}>
                Continue
              </button>
              <button
                type="button"
                onClick={() =>
                  void runAction(deleteDraft(pick(d, 'id')), 'Draft deleted', 'Could not delete draft')
                }
                className={SMALL_BTN}
              >
                Delete
              </button>
            </div>
          ))}
        </section>
      )}
      {scheduled.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">Scheduled · {scheduled.length}</h2>
          {scheduled.map((p) => (
            <div key={pick(p, 'id')} className="flex items-center gap-2 py-1.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate">{label(p)}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {formatDate(pick(p, 'scheduledAt', 'scheduled_at', 'scheduledFor', 'scheduled_for'), true)}
                </span>
              </span>
              <button
                type="button"
                onClick={() =>
                  void runAction(
                    deleteScheduled(pick(p, 'id')),
                    'Scheduled post cancelled',
                    'Could not cancel scheduled post'
                  )
                }
                className={SMALL_BTN}
              >
                Cancel
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
