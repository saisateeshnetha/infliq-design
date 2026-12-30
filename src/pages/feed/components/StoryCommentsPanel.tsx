/**
 * @module pages/feed/components/StoryCommentsPanel.tsx
 * Replies on a story, deletable by the reply author or the story owner.
 */
import { X } from 'lucide-react';
import { useDeleteStoryCommentMutation, useGetStoryCommentsQuery } from '@/services/api';
import { asList, pick, runAction, toPerson } from '@/utils/apiShapes';
import { useAppSelector } from '@/store/hooks';
import { ListStatus, SMALL_BTN } from '@/components/common/ui';

export function StoryCommentsPanel({
  storyId,
  isOwner,
  onClose,
}: {
  storyId: string;
  isOwner: boolean;
  onClose: () => void;
}) {
  const myId = useAppSelector((s) => s.auth.user?.id);
  const { data, isLoading, isError } = useGetStoryCommentsQuery(storyId);
  const [deleteComment] = useDeleteStoryCommentMutation();
  const comments = asList(data?.comments);

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="absolute inset-0 z-[1010] flex items-end overflow-hidden rounded-[28px] bg-black/45"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[72%] w-full flex-col rounded-t-[26px] bg-white p-4 text-black dark:bg-[#16142a] dark:text-white"
      >
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold">Replies · {data?.totalComments ?? comments.length}</h3>
          <button type="button" onClick={onClose} aria-label="Close replies" className="p-1 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ListStatus loading={isLoading} error={isError} empty={comments.length === 0} emptyText="No replies yet." />
          {comments.map((c) => {
            const person = toPerson(c);
            const authorId = pick(c, 'author_id', 'authorId') || person.id;
            const commentId = pick(c, 'id');
            return (
              <div key={commentId} className="flex items-start gap-3 py-2">
                <img src={person.avatar} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                <p className="min-w-0 flex-1 text-xs">
                  <span className="font-semibold">{person.name}</span> {pick(c, 'body', 'text')}
                </p>
                {(isOwner || authorId === myId) && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        deleteComment({ storyId, commentId }),
                        'Reply deleted',
                        'Could not delete reply'
                      )
                    }
                    className={SMALL_BTN}
                  >
                    Delete
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
