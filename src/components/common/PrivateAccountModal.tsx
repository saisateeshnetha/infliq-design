/**
 * @module components/common/PrivateAccountModal.tsx
 * Shown when a post is hidden by a private account or a private community.
 */
import { useState } from 'react';
import { Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import defaultAvatar from '@/assets/default-avatar.svg';
import { ModalShell, PRIMARY_BTN } from '@/components/common/ui';
import { useSyncFollowProfileMutation } from '@/services/api';
import { PRIVATE_ACCOUNT_MESSAGE, errorMessage, type PrivatePost } from '@/utils/apiShapes';

export function PrivateAccountModal({ post, onClose }: { post: PrivatePost; onClose: () => void }) {
  const { owner, message } = post;
  const [followState, setFollowState] = useState<'Follow' | 'Requested' | 'Following'>('Follow');
  const [follow, { isLoading }] = useSyncFollowProfileMutation();
  const handleFollow = async (profileId: string) => {
    try {
      const answer = (await follow({ profileId }).unwrap()) as { requested?: boolean } | undefined;
      setFollowState(answer?.requested ? 'Requested' : 'Following');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not send follow request'));
    }
  };
  return (
    <ModalShell title={message} onClose={onClose}>
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        {owner ? (
          <img
            src={owner.avatar || defaultAvatar}
            alt=""
            className="h-16 w-16 rounded-full bg-[#f2eefd] object-cover"
          />
        ) : (
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#b794ff]">
            <Lock className="h-7 w-7" />
          </span>
        )}
        {owner && <p className="text-[15px] font-bold text-black dark:text-white">{owner.name}</p>}
        {message === PRIVATE_ACCOUNT_MESSAGE && (
          <p className="text-[13px] text-[#595959] dark:text-slate-400">
            Only approved followers can see this post.
          </p>
        )}
        {owner && (
          <button
            type="button"
            disabled={isLoading || followState !== 'Follow'}
            onClick={() => void handleFollow(owner.id)}
            className={PRIMARY_BTN}
          >
            {followState}
          </button>
        )}
      </div>
    </ModalShell>
  );
}
