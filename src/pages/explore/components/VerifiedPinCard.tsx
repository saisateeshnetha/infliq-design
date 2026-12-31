/**
 * @module pages/explore/components/VerifiedPinCard.tsx
 * Verified creator card on the Explore map: tall photo with the avatar on desktop, small ringed photo on phones.
 */
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import type { VerifiedPin } from '@/types';

export function VerifiedPinCard({ pin, onSelect }: { pin: VerifiedPin; onSelect: (pin: VerifiedPin) => void }) {
  return (
    <button
      type="button"
      aria-label={`${pin.author}${pin.caption ? `: ${pin.caption}` : ''}`}
      onClick={() => onSelect(pin)}
      className="pointer-events-auto relative block cursor-pointer transition hover:z-30 hover:brightness-105 max-sm:rounded-[17px] max-sm:bg-linear-to-b max-sm:from-[#e5ff00] max-sm:to-[#5f03ff] max-sm:p-[3px] max-sm:shadow-lg"
    >
      <span className="block h-[156px] w-[105px] overflow-hidden rounded-[20px] border-[3px] border-white bg-white dark:border-[#1e293b] shadow-[0_4px_12px_rgb(0_0_0/0.3)] max-sm:h-[52px] max-sm:w-[52px] max-sm:rounded-[14px] max-sm:border-0 max-sm:shadow-none">
        {pin.image ? (
          <img src={pin.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-linear-to-br from-[#5f03ff] to-[#1b1035] p-2 text-center max-sm:p-1">
            <span className="line-clamp-3 text-[10px] font-medium break-words text-white max-sm:text-[8px]">
              {pin.caption || pin.author}
            </span>
          </span>
        )}
      </span>
      <span className="absolute top-2 right-2.5 max-sm:top-auto max-sm:-right-2 max-sm:-bottom-1.5 max-sm:rounded-full max-sm:bg-white max-sm:p-0.5">
        <VerifiedBadge size={18} className="sm:h-5 sm:w-5" />
      </span>
      <img
        src={pin.avatar}
        alt=""
        className="absolute -bottom-[21px] left-1/2 h-[53px] w-[53px] -translate-x-1/2 rounded-full border-2 border-white object-cover shadow-md dark:border-[#1e293b] max-sm:hidden"
      />
    </button>
  );
}
