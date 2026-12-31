/**
 * @module pages/community/components/CommunityDetailsModal.tsx
 * Shows what a community is about before joining it.
 */
import { UsersRound } from 'lucide-react';
import { ModalShell, PRIMARY_BTN, SMALL_BTN } from '@/components/common/ui';
import type { CommunityItem } from '@/types';

interface CommunityDetailsModalProps {
  community: CommunityItem;
  onClose: () => void;
  onToggleJoin: () => void;
  onShowMembers: () => void;
}

export function CommunityDetailsModal({
  community,
  onClose,
  onToggleJoin,
  onShowMembers,
}: CommunityDetailsModalProps) {
  const { membersCount } = community;
  const facts = [
    community.category,
    community.isPrivate ? 'Private' : 'Public',
    membersCount === undefined ? '' : `${membersCount} ${membersCount === 1 ? 'member' : 'members'}`,
  ].filter(Boolean);

  return (
    <ModalShell title={community.name} onClose={onClose}>
      <div className="h-[180px] overflow-hidden rounded-[16px] bg-gradient-to-br from-[#5f03ff]/15 to-[#3b82f6]/15 dark:from-[#5f03ff]/20 dark:to-[#16132b]">
        {community.image ? (
          <img src={community.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <UsersRound className="h-10 w-10 text-[#5f03ff]/60 dark:text-[#b794ff]/60" />
          </div>
        )}
      </div>
      <p className="mt-3 text-xs font-semibold text-[#5f03ff] dark:text-[#b794ff]">{facts.join(' · ')}</p>
      <p className="mt-2 text-sm break-words whitespace-pre-line text-black dark:text-slate-200">
        {community.description || 'No description yet.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onToggleJoin} className={community.joined || community.requested ? SMALL_BTN : PRIMARY_BTN}>
          {community.joined ? 'Leave community' : community.requested ? 'Cancel request' : community.isPrivate ? 'Request to join' : 'Join'}
        </button>
        <button type="button" onClick={onShowMembers} className={SMALL_BTN}>
          View members
        </button>
      </div>
    </ModalShell>
  );
}
