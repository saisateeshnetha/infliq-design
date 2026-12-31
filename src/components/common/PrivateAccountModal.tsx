/**
 * @module components/common/PrivateAccountModal.tsx
 * Shown when a post belongs to a private account the viewer does not follow.
 */
import { useState } from 'react';
import { Lock } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { ModalShell, PRIMARY_BTN } from '@/components/common/ui';
import { useSendFollowRequestMutation } from '@/services/api';
import { PRIVATE_ACCOUNT_MESSAGE, runAction, type ApiPerson } from '@/utils/apiShapes';

export function PrivateAccountModal({ owner, onClose }: { owner: ApiPerson | null; onClose: () => void }) {
  const [requested, setRequested] = useState(false);
  const [sendRequest, { isLoading }] = useSendFollowRequestMutation();
  return (
    <ModalShell title={PRIVATE_ACCOUNT_MESSAGE} onClose={onClose}>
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
        <p className="text-[13px] text-[#595959] dark:text-slate-400">
          Only approved followers can see this post.
        </p>
        {owner && (
          <button
            type="button"
            disabled={isLoading || requested}
            onClick={async () => {
              if (await runAction(sendRequest(owner.id), 'Follow request sent', 'Could not send follow request')) {
                setRequested(true);
              }
            }}
            className={PRIMARY_BTN}
          >
            {requested ? 'Requested' : 'Follow'}
          </button>
        )}
      </div>
    </ModalShell>
  );
}
