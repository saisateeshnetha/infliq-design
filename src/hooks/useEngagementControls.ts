/**
 * @module hooks/useEngagementControls.ts
 * Per-post "hide likes", "hide shares" and "comments off" settings, saved on the server.
 */
import { useState } from 'react';
import { runAction } from '@/utils/apiShapes';
import { useUpdateFeedPostMutation } from '@/services/api';
import type { EngagementControls } from '@/types';

const MESSAGES: Record<keyof EngagementControls, [on: string, off: string]> = {
  hideLikeCount: ['Like count hidden', 'Like count visible'],
  hideShareCount: ['Share count hidden', 'Share count visible'],
  commentsDisabled: ['Commenting turned off', 'Commenting turned on'],
};

export function useEngagementControls(post: (EngagementControls & { id: string }) | null | undefined) {
  const [updatePost] = useUpdateFeedPostMutation();
  const [saved, setSaved] = useState<Record<string, EngagementControls>>({});
  const id = post?.id ?? '';
  /** Settings of any post in the same list, with changes made here included. */
  const controlsOf = (item: typeof post): EngagementControls => {
    const own = saved[item?.id ?? ''];
    return {
      hideLikeCount: own?.hideLikeCount ?? Boolean(item?.hideLikeCount),
      hideShareCount: own?.hideShareCount ?? Boolean(item?.hideShareCount),
      commentsDisabled: own?.commentsDisabled ?? Boolean(item?.commentsDisabled),
    };
  };
  const controls = controlsOf(post);

  const toggle = async (key: keyof EngagementControls) => {
    const next = !controls[key];
    const ok = await runAction(
      updatePost({ postId: id, [key]: next }),
      MESSAGES[key][next ? 0 : 1],
      'Could not update this post'
    );
    if (ok) setSaved((prev) => ({ ...prev, [id]: { ...prev[id], [key]: next } }));
  };

  return { controls, controlsOf, toggle };
}
