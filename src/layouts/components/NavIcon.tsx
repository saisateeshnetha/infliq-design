/**
 * @module layouts/components/NavIcon.tsx
 * Icon of a main menu item, with its active version.
 */
import { ROUTES } from '@/constants/navigation';
import { FIGMA_ICONS } from '@/constants/media';
import type { RouteId } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';

export function NavIcon({
  id,
  active,
  solid = false,
  className = 'h-[20px] w-[20px]',
}: {
  id: RouteId | 'create';
  active: boolean;
  /** Filled globe of the phone tab bar. */
  solid?: boolean;
  className?: string;
}) {
  let src = FIGMA_ICONS.navExplore;
  if (id === ROUTES.EXPLORE) {
    src = active ? (solid ? FIGMA_ICONS.navExploreSolid : FIGMA_ICONS.navExploreActive) : FIGMA_ICONS.navExplore;
  } else if (id === ROUTES.FEED) {
    src = active ? FIGMA_ICONS.navFeed : FIGMA_ICONS.navFeedInactive;
  } else if (id === ROUTES.VIDEOS) {
    src = active ? FIGMA_ICONS.navVideosActive : FIGMA_ICONS.navVideos;
  } else if (id === ROUTES.COMMUNITY) {
    src = FIGMA_ICONS.navCommunity;
  } else if (id === ROUTES.BUZZ) {
    src = active ? FIGMA_ICONS.navBuzzActive : FIGMA_ICONS.navBuzz;
  }

  return <FigmaIcon src={src} mode="mask" className={className} />;
}
