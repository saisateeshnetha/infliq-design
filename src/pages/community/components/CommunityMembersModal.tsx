/**
 * @module pages/community/components/CommunityMembersModal.tsx
 * Community member list with owner and moderator controls and pending join requests.
 */
import { useState } from 'react';
import {
  useApproveCommunityRequestMutation,
  useGetCommunityMembersQuery,
  useGetCommunityRequestsQuery,
  useRejectCommunityRequestMutation,
  useRemoveCommunityMemberMutation,
  useUpdateCommunityMemberRoleMutation,
} from '@/services/api';
import { asList, pick, runAction, toPerson } from '@/utils/apiShapes';
import { useAppSelector } from '@/store/hooks';
import { ListStatus, ModalShell, PersonRow, SMALL_BTN } from '@/components/common/ui';

interface CommunityMembersModalProps {
  community: { id: string; name: string };
  onClose: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function CommunityMembersModal({ community, onClose, onOpenProfile }: CommunityMembersModalProps) {
  const myId = useAppSelector((s) => s.auth.user?.id);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const { data, isLoading, isError } = useGetCommunityMembersQuery(community.id);
  const members = asList(data?.members).map((m) => ({
    ...toPerson(m),
    role: pick(m, 'role', 'memberRole', 'member_role').toLowerCase() || 'member',
  }));
  const myRole = members.find((m) => m.id === myId)?.role;
  const isOwner = myRole === 'owner';
  const canModerate = isOwner || myRole === 'moderator' || myRole === 'admin';
  const requests = useGetCommunityRequestsQuery(community.id, { skip: !canModerate });
  const pending = asList(requests.data?.requests);
  const [approve] = useApproveCommunityRequestMutation();
  const [reject] = useRejectCommunityRequestMutation();
  const [updateRole] = useUpdateCommunityMemberRoleMutation();
  const [removeMember] = useRemoveCommunityMemberMutation();

  const openProfile = (id: string, name: string) => {
    onClose();
    onOpenProfile?.(id, name);
  };

  return (
    <ModalShell title={`${community.name} · Members`} onClose={onClose}>
      {pending.length > 0 && (
        <section className="mb-4 border-b border-black/10 pb-3 dark:border-white/10">
          <h4 className="mb-1 text-xs font-bold text-black dark:text-white">
            Join requests · {pending.length}
          </h4>
          {pending.map((r) => {
            const reqId = pick(r, 'id', 'requestId', 'request_id');
            const person = toPerson(r);
            return (
              <PersonRow key={reqId} person={person} onOpen={openProfile}>
                <button
                  type="button"
                  onClick={() =>
                    void runAction(
                      approve({ communityId: community.id, reqId }),
                      `${person.name} approved`,
                      'Could not approve request'
                    )
                  }
                  className={SMALL_BTN}
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void runAction(
                      reject({ communityId: community.id, reqId }),
                      `${person.name} declined`,
                      'Could not decline request'
                    )
                  }
                  className={SMALL_BTN}
                >
                  Decline
                </button>
              </PersonRow>
            );
          })}
        </section>
      )}
      <ListStatus
        loading={isLoading}
        error={isError}
        empty={members.length === 0}
        emptyText="No members found yet."
      />
      {members.map((m) => {
        const manageable = canModerate && m.id !== myId && m.role !== 'owner';
        return (
          <PersonRow key={m.id} person={m} onOpen={openProfile}>
            {manageable && isOwner ? (
              <select
                value={m.role}
                aria-label={`Role for ${m.name}`}
                onChange={(e) =>
                  void runAction(
                    updateRole({ communityId: community.id, userId: m.id, role: e.target.value }),
                    `${m.name} is now ${e.target.value}`,
                    'Could not update role'
                  )
                }
                className="h-8 rounded-lg border border-black/15 bg-white px-2 text-xs capitalize dark:border-white/20 dark:bg-[#141226] dark:text-white"
              >
                {[...new Set([m.role, 'member', 'moderator'])].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            ) : (
              m.role !== 'member' && (
                <span className="text-xs capitalize text-slate-500 dark:text-slate-400">{m.role}</span>
              )
            )}
            {manageable && (
              <button
                type="button"
                onClick={() => {
                  if (confirmId !== m.id) {
                    setConfirmId(m.id);
                    return;
                  }
                  setConfirmId(null);
                  void runAction(
                    removeMember({ communityId: community.id, userId: m.id }),
                    `${m.name} removed`,
                    'Could not remove member'
                  );
                }}
                className={SMALL_BTN}
              >
                {confirmId === m.id ? 'Confirm remove' : 'Remove'}
              </button>
            )}
          </PersonRow>
        );
      })}
    </ModalShell>
  );
}
