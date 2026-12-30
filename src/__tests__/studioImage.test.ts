/** The picture maths behind the create studio. */
import { describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import {
  applyColorFilter,
  coverScale,
  filterString,
  fitInBox,
  hasEdits,
  keepInside,
  NEUTRAL_EDITS,
  type StudioEdits,
} from '@/utils/studioImage';

const text = { value: '' } as StudioEdits['text'];
const plain: StudioEdits = { ...NEUTRAL_EDITS, filterCss: 'none', crop: null, text };
const pixel = (css: string, ...rgb: number[]) => {
  const data = new Uint8ClampedArray([...rgb, 255]);
  applyColorFilter(data, css);
  return [...data];
};

describe('studio picture', () => {
  it('keeps the shape of wide and tall pictures', () => {
    expect(fitInBox(1560, 460)).toEqual({ width: 780, height: 230 });
    expect(fitInBox(900, 1600)).toEqual({ width: 259, height: 460 });
  });

  it('grows a turned picture just enough to hide empty corners', () => {
    expect(coverScale(400, 300, 0)).toBe(1);
    expect(coverScale(100, 100, 45)).toBeCloseTo(Math.SQRT2);
    expect(coverScale(400, 300, -20)).toBeCloseTo(coverScale(400, 300, 20));
  });

  it('knows an untouched picture from an edited one', () => {
    expect(hasEdits(plain)).toBe(false);
    expect(hasEdits({ ...plain, text: { ...text, value: '  ' } })).toBe(false);
    expect(hasEdits({ ...plain, rotation: 5 })).toBe(true);
    expect(hasEdits({ ...plain, text: { ...text, value: 'Hi' } })).toBe(true);
    expect(filterString({ ...plain, filterCss: 'sepia(0.2)', brightness: 120, blur: 3 })).toBe(
      'sepia(0.2) brightness(1.2) blur(3px)'
    );
  });

  it('applies colour filters where the browser cannot', () => {
    expect(pixel('grayscale(1)', 255, 0, 0)).toEqual([54, 54, 54, 255]);
    expect(pixel('brightness(1.5) blur(3px)', 100, 20, 0)).toEqual([150, 30, 0, 255]);
    expect(pixel('contrast(0)', 10, 200, 90)).toEqual([128, 128, 128, 255]);
    expect(pixel('hue-rotate(0deg) saturate(1) sepia(0)', 10, 200, 90)).toEqual([10, 200, 90, 255]);
  });
});

describe('text on the picture', () => {
  it('stays inside after a crop, and tall text can still be moved', () => {
    expect(keepInside(400, 100, 460)).toBe(360);
    expect(keepInside(-20, 100, 460)).toBe(0);
    expect(keepInside(-500, 600, 460)).toBe(-140);
  });
});
