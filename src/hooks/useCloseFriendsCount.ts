/**
 * @module hooks/useCloseFriendsCount.ts
 * Number of close friends on the signed-in account.
 */
import { asList } from '@/utils/apiShapes';
import { useGetCloseFriendsQuery } from '@/services/api';

export function useCloseFriendsCount(): number {
  const { data } = useGetCloseFriendsQuery();
  return data?.count ?? asList(data?.closeFriends).length;
}
