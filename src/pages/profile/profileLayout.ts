/**
 * @module pages/profile/profileLayout.ts
 * Layout shared by the own and public profile. Every screen size follows the Figma profile frame:
 * photo beside the counts, then name, bio and link, then two wide buttons. From `md` up it is a card.
 */
export const PROFILE_CARD =
  'md:rounded-[25px] md:bg-white md:p-6 md:shadow-[0_0_4px_rgba(0,0,0,0.15)] dark:md:bg-[#111827] dark:md:shadow-none';

export const PROFILE_HEAD =
  'flex items-center gap-[clamp(14px,6.5vw,30px)] max-[339px]:flex-col max-[339px]:gap-3 md:gap-10';

export const PROFILE_AVATAR =
  'h-[81px] w-[81px] shrink-0 rounded-full p-[3px] md:h-[104px] md:w-[104px]';

export const PROFILE_STATS = 'flex min-w-0 flex-1 justify-between max-[339px]:w-full';

export const PROFILE_STAT = 'py-1 text-right transition cursor-pointer md:hover:opacity-70';

export const PROFILE_STAT_VALUE =
  'text-[20px] leading-[1.15] font-bold text-black md:text-[24px] dark:text-white';

export const PROFILE_STAT_LABEL =
  'text-[12px] leading-4 font-medium text-[#939393] md:mt-0.5 md:text-[14px] dark:text-slate-400';

export const PROFILE_NAME =
  'mt-[11px] text-[18px] leading-[23px] font-semibold text-black md:mt-4 md:text-[20px] md:leading-7 dark:text-white';

export const PROFILE_INFO = 'mt-0.5 space-y-0.5 text-left';

export const PROFILE_ACTIONS = 'mt-4 flex gap-[clamp(12px,8vw,35px)] md:mt-5 md:gap-4';

export const PROFILE_ACTION =
  'h-11 flex-1 rounded-full text-[16px] font-medium whitespace-nowrap transition cursor-pointer';

export const PROFILE_GRID =
  'mt-[18px] grid grid-cols-2 [grid-auto-flow:dense] auto-rows-[37.7vw] gap-x-3 gap-y-[9px] md:mt-4 md:auto-rows-auto md:grid-cols-3 md:gap-2';

export const PROFILE_TILE =
  'group relative overflow-hidden rounded-[23px] bg-[#f2eefd] md:aspect-square md:rounded-[14px] dark:bg-[#111827] cursor-pointer';

const LEFT = 'max-md:col-start-1';
const RIGHT = 'max-md:col-start-2';
const TALL = 'max-md:row-span-2';

/** Each group of three is two short tiles beside one tall tile, and the tall side alternates. */
export function mosaicTile(index: number, total: number): string {
  const slot = index % 3;
  const groupSize = Math.min(3, total - (index - slot));
  if (groupSize < 3) return slot === 0 ? LEFT : RIGHT;
  const tallOnRight = Math.floor(index / 3) % 2 === 0;
  if (tallOnRight) return slot === 2 ? `${RIGHT} ${TALL}` : LEFT;
  return slot === 0 ? `${LEFT} ${TALL}` : RIGHT;
}
