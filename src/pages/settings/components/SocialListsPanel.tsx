/**
 * @module pages/settings/components/SocialListsPanel.tsx
 * Close friends, blocked, restricted, and muted account management.
 */
import {
  useBlockUserMutation,
  useGetBlockedUsersQuery,
  useGetCloseFriendsQuery,
  useGetMutedUsersQuery,
  useGetRestrictedUsersQuery,
  useMuteUserMutation,
  useToggleCloseFriendMutation,
  useToggleRestrictUserMutation,
} from '@/services/api';
import { asList, runAction, toPerson, type ApiPerson } from '@/utils/apiShapes';
import { ListStatus, PANEL_CLASS, PersonRow, SMALL_BTN } from '@/components/common/ui';

type OpenProfile = (userId: string, handle?: string) => void;

export function CloseFriendsPanel({
  following,
  onOpenProfile,
}: {
  following: ApiPerson[];
  onOpenProfile?: OpenProfile;
}) {
  const { data, isLoading, isError } = useGetCloseFriendsQuery();
  const [toggleCloseFriend, { isLoading: saving }] = useToggleCloseFriendMutation();
  const friends = asList(data?.closeFriends).map(toPerson);
  const friendIds = new Set(friends.map((f) => f.id));
  const people = [...friends, ...following.filter((f) => !friendIds.has(f.id))];

  return (
    <div className={PANEL_CLASS}>
      <ListStatus
        loading={isLoading}
        error={isError}
        empty={people.length === 0}
        emptyText="Follow people first to add them to Close Friends."
      />
      {!isLoading &&
        !isError &&
        people.map((p) => {
          const isFriend = friendIds.has(p.id);
          return (
            <PersonRow key={p.id} person={p} onOpen={onOpenProfile}>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void runAction(
                    toggleCloseFriend({ targetUserId: p.id, remove: isFriend }),
                    isFriend ? `${p.name} removed from Close Friends` : `${p.name} added to Close Friends`,
                    'Could not update Close Friends'
                  )
                }
                className={SMALL_BTN}
              >
                {isFriend ? 'Remove' : 'Add'}
              </button>
            </PersonRow>
          );
        })}
    </div>
  );
}

export function LimitedAccountsPanel({
  only,
  onOpenProfile,
}: {
  /** Show just this list. */
  only?: 'Blocked' | 'Restricted' | 'Muted';
  onOpenProfile?: OpenProfile;
}) {
  const blocked = useGetBlockedUsersQuery();
  const restricted = useGetRestrictedUsersQuery();
  const muted = useGetMutedUsersQuery();
  const [blockUser] = useBlockUserMutation();
  const [restrictUser] = useToggleRestrictUserMutation();
  const [muteUser] = useMuteUserMutation();

  const groups = [
    {
      title: 'Blocked',
      action: 'Unblock',
      query: blocked,
      people: asList(blocked.data?.blocked).map(toPerson),
      undo: (id: string) => blockUser({ targetUserId: id, unblock: true }),
    },
    {
      title: 'Restricted',
      action: 'Unrestrict',
      query: restricted,
      people: asList(restricted.data?.restricted).map(toPerson),
      undo: (id: string) => restrictUser({ targetUserId: id, unrestrict: true }),
    },
    {
      title: 'Muted',
      action: 'Unmute',
      query: muted,
      people: asList(muted.data?.muted).map(toPerson),
      undo: (id: string) => muteUser({ targetUserId: id, unmute: true }),
    },
  ];

  return (
    <div className={PANEL_CLASS}>
      {groups.filter((g) => !only || g.title === only).map((g) => (
        <section key={g.title}>
          <h3 className="text-xs font-bold text-black dark:text-white">
            {g.title} · {g.people.length}
          </h3>
          <ListStatus
            loading={g.query.isLoading}
            error={g.query.isError}
            empty={g.people.length === 0}
            emptyText={`No ${g.title.toLowerCase()} accounts.`}
          />
          {g.people.map((p) => (
            <PersonRow key={p.id} person={p} onOpen={onOpenProfile}>
              <button
                type="button"
                onClick={() =>
                  void runAction(g.undo(p.id), `${p.name}: ${g.action.toLowerCase()} done`, `Could not ${g.action.toLowerCase()} this account`)
                }
                className={SMALL_BTN}
              >
                {g.action}
              </button>
            </PersonRow>
          ))}
        </section>
      ))}
    </div>
  );
}
