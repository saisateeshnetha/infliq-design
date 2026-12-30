import { describe, expect, it } from 'vitest';
import { PULSE_SPOTS, spotStyle, toScreens, VERIFIED_SPOTS } from '@/pages/explore/components/mapSpots';

describe('explore map spots', () => {
  it('shows every card once, at most one per spot', () => {
    const cards = Array.from({ length: 16 }, (_, i) => i);
    const screens = toScreens(cards, PULSE_SPOTS.length);
    expect(screens.map((s) => s.length)).toEqual([7, 7, 2]);
    expect(screens.flat()).toEqual(cards);
    expect(toScreens([], VERIFIED_SPOTS.length)).toEqual([]);
  });

  it('gives desktop and phone positions as percentages', () => {
    expect(spotStyle({ at: [11, 13.8], phoneAt: [8, 18] })).toEqual({
      '--spot-x': '11%',
      '--spot-y': '13.8%',
      '--spot-px': '8%',
      '--spot-py': '18%',
    });
  });
});
