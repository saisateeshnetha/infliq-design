/**
 * @module pages/profile/components/HighlightEditModal.tsx
 * Renames a story highlight and chooses which archived stories it contains.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { runAction } from '@/utils/apiShapes';
import { useUpdateHighlightMutation } from '@/services/api';
import type { FeedPost } from '@/types';
import { INPUT_CLASS, ModalShell, PRIMARY_BTN } from '@/components/common/ui';
import { HighlightStoryPicker } from './HighlightStories';

export interface HighlightItem {
  id: string;
  title: string;
  image: string;
  storyIds?: string[];
  stories?: FeedPost[];
}

export function HighlightEditModal({
  highlight,
  onClose,
}: {
  highlight: HighlightItem;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(highlight.title);
  const [storyIds, setStoryIds] = useState(highlight.storyIds ?? []);
  const [updateHighlight, { isLoading: saving }] = useUpdateHighlightMutation();

  return (
    <ModalShell title="Edit highlight" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) {
            toast.error('Please enter a highlight name');
            return;
          }
          const ok = await runAction(
            updateHighlight({ id: highlight.id, title: title.trim(), storyIds }),
            'Highlight updated',
            'Could not update highlight'
          );
          if (ok) onClose();
        }}
        className="space-y-4"
      >
        <label className="block text-xs font-semibold text-black dark:text-slate-200">
          Highlight name
          <input
            type="text"
            maxLength={24}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <HighlightStoryPicker storyIds={storyIds} onChange={setStoryIds} saved={highlight.stories} />
        <button type="submit" disabled={saving} className={PRIMARY_BTN}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </form>
    </ModalShell>
  );
}
