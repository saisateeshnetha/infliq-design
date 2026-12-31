/**
 * @module pages/community/components/CommunityCreator.tsx
 * Photo and name of the person who created a community. Opens their profile.
 */
import defaultAvatar from '@/assets/default-avatar.svg';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { useGetPublicUserQuery } from '@/services/api';
import { toPerson, type ApiRecord } from '@/utils/apiShapes';

interface CommunityCreatorProps {
  userId: string;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function CommunityCreator({ userId, onOpenProfile }: CommunityCreatorProps) {
  const { data } = useGetPublicUserQuery(userId);
  if (!data?.user) return null;
  const creator = toPerson(data.user as unknown as ApiRecord);

  return (
    <button
      type="button"
      onClick={() => onOpenProfile?.(creator.id, creator.username || creator.name)}
      aria-label={`Created by ${creator.name}. Open profile`}
      className="mt-1 flex max-w-full items-center gap-1.5 text-left text-[12px] leading-[16px] text-[#737373] hover:opacity-80 dark:text-slate-400 cursor-pointer"
    >
      <span className="shrink-0">Created by</span>
      <img
        src={creator.avatar || defaultAvatar}
        alt=""
        onError={(e) => {
          e.currentTarget.src = defaultAvatar;
        }}
        className="h-5 w-5 shrink-0 rounded-full bg-[#f2eefd] object-cover"
      />
      <span className="truncate font-bold text-black dark:text-[#f8fafc]">{creator.name}</span>
      {creator.verified && <VerifiedBadge size={13} />}
    </button>
  );
}
