/**
 * @module pages/profile/profileLayout.ts
 * Layout shared by the own and public profile. Phones follow the Figma profile frame; from `md` up
 * the header becomes a compact card sized by its own width, since the right rail narrows the column.
 */
export const PROFILE_CARD =
  'md:grid md:grid-cols-[104px_minmax(0,1fr)] md:gap-x-6 md:rounded-[25px] md:bg-white md:p-6 md:shadow-[0_0_4px_rgba(0,0,0,0.15)] @[600px]:grid-cols-[112px_minmax(0,1fr)_auto] dark:md:bg-[#111827] dark:md:shadow-none';

export const PROFILE_HEAD =
  'flex items-center gap-[clamp(14px,6.5vw,30px)] max-[339px]:flex-col max-[339px]:gap-3 md:contents';

export const PROFILE_AVATAR =
  'h-[81px] w-[81px] shrink-0 rounded-full p-[3px] md:col-start-1 md:row-start-1 md:row-span-3 md:self-start md:h-[104px] md:w-[104px] @[600px]:h-28 @[600px]:w-28';

export const PROFILE_STATS =
  'flex flex-1 justify-between max-[339px]:w-full md:col-start-2 md:row-start-2 md:mt-3 md:flex-wrap md:justify-start md:gap-x-3 md:gap-y-1 @[600px]:col-span-2 @[600px]:gap-x-7';

export const PROFILE_STAT =
  'py-1 text-right transition cursor-pointer md:flex md:items-baseline md:gap-1 @[600px]:gap-1.5 md:py-0 md:hover:opacity-70';

export const PROFILE_STAT_VALUE =
  'text-[20px] leading-[1.15] font-bold text-black md:text-[16px] dark:text-white';

export const PROFILE_STAT_LABEL =
  'text-[12px] leading-4 font-medium text-[#939393] md:text-[13px] @[600px]:text-[14px] md:text-[#7b7b7b] dark:text-slate-400';

export const PROFILE_NAME =
  'mt-[11px] text-[18px] leading-[23px] font-semibold text-black md:col-start-2 md:row-start-1 md:mt-0 md:min-w-0 md:self-center md:text-[20px] md:leading-9 dark:text-white';

export const PROFILE_INFO =
  'mt-0.5 space-y-0.5 text-left md:col-start-2 md:row-start-3 md:mt-2.5 @[600px]:col-span-2';

export const PROFILE_ACTIONS =
  'mt-4 flex gap-[clamp(12px,8vw,35px)] md:col-span-2 md:mt-5 md:gap-2 @[600px]:col-span-1 @[600px]:col-start-3 @[600px]:row-start-1 @[600px]:mt-0';

export const PROFILE_ACTION =
  'h-11 flex-1 rounded-full text-[16px] font-medium whitespace-nowrap transition md:h-9 md:px-[18px] md:text-[14px] md:font-semibold @[600px]:flex-none cursor-pointer';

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
