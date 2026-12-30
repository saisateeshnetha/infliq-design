/**
 * @module pages/explore/components/mapSpots.ts
 * Where the Explore cards sit over the map, as percentages of the map area (Figma: Explore, Explore / Verified).
 */
import type { CSSProperties } from 'react';

export type CardShape = 'tall' | 'portrait' | 'wide';

export interface MapSpot {
  /** Left and top on desktop. */
  at: [number, number];
  /** Left and top on phones. */
  phoneAt: [number, number];
  shape: CardShape;
  dateTag: 'left' | 'right';
}

export const PULSE_SPOTS: MapSpot[] = [
  { at: [11, 13.8], phoneAt: [8, 18], shape: 'portrait', dateTag: 'left' },
  { at: [75.4, 10.8], phoneAt: [57, 11], shape: 'wide', dateTag: 'left' },
  { at: [14.6, 35.4], phoneAt: [43, 34], shape: 'portrait', dateTag: 'right' },
  { at: [58, 36], phoneAt: [64, 32], shape: 'portrait', dateTag: 'left' },
  { at: [11.7, 72.4], phoneAt: [4, 62], shape: 'tall', dateTag: 'right' },
  { at: [36, 64], phoneAt: [36, 63], shape: 'portrait', dateTag: 'right' },
  { at: [64.6, 58], phoneAt: [66, 58], shape: 'wide', dateTag: 'right' },
];

export const VERIFIED_SPOTS: Pick<MapSpot, 'at' | 'phoneAt'>[] = [
  { at: [22.4, 14], phoneAt: [65, 16] },
  { at: [61, 16.5], phoneAt: [36, 30] },
  { at: [17.4, 48.7], phoneAt: [74, 35] },
  { at: [66, 56.4], phoneAt: [15, 43] },
  { at: [35, 72], phoneAt: [77, 60] },
];

export const SPOT_CLASS = 'absolute left-(--spot-px) top-(--spot-py) sm:left-[min(var(--spot-x),calc(100%-140px))] sm:top-(--spot-y)';

export function spotStyle({ at, phoneAt }: Pick<MapSpot, 'at' | 'phoneAt'>): CSSProperties {
  return {
    '--spot-x': `${at[0]}%`,
    '--spot-y': `${at[1]}%`,
    '--spot-px': `${phoneAt[0]}%`,
    '--spot-py': `${phoneAt[1]}%`,
  } as CSSProperties;
}

/** Splits cards into map-sized screens, one card per spot. */
export function toScreens<T>(items: T[], perScreen: number): T[][] {
  const screens: T[][] = [];
  for (let i = 0; i < items.length; i += perScreen) screens.push(items.slice(i, i + perScreen));
  return screens;
}
