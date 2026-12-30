import { describe, expect, it } from 'vitest';
import { swipeStep, wheelStep, type WheelState } from '@/hooks/useReelScroll';
import reducer, { nextShort, setShortIndex } from '@/store/slices/videosSlice';

const run = (events: Array<[delta: number, at: number]>) => {
  const state: WheelState = { lastEventAt: -Infinity, lastStepAt: -Infinity, lastSize: 0 };
  return events.map(([delta, at]) => wheelStep(state, delta, at));
};

describe('wheelStep', () => {
  it('moves one short for one trackpad swipe, however long it glides on', () => {
    const glide = Array.from({ length: 80 }, (_, i): [number, number] => [140 * 0.95 ** i, i * 16]);
    expect(run(glide).filter(Boolean)).toEqual([1]);
  });

  it('moves again for a second swipe after a pause', () => {
    expect(
      run([
        [90, 0],
        [60, 16],
        [20, 32],
        [90, 400],
      ])
    ).toEqual([1, 0, 0, 1]);
  });

  it('goes back when the wheel turns up', () => {
    expect(run([[-100, 0]])).toEqual([-1]);
  });

  it('keeps stepping calmly while a mouse wheel keeps turning', () => {
    const turning = Array.from({ length: 21 }, (_, i): [number, number] => [100, i * 100]);
    expect(run(turning).filter(Boolean)).toHaveLength(3);
  });

  it('ignores a wheel that barely moves', () => {
    expect(run([[2, 0]])).toEqual([0]);
  });
});

describe('swipeStep', () => {
  const swipe = (ys: number[], gap = 16) => ys.map((y, i) => ({ y, at: i * gap }));

  it('goes to the next short on an upward swipe and back on a downward one', () => {
    expect(swipeStep(swipe([600, 560, 520, 480]), 60)).toBe(1);
    expect(swipeStep(swipe([300, 340, 380, 420]), 60)).toBe(-1);
  });

  it('stays when the finger stopped before lifting', () => {
    expect(swipeStep(swipe([600, 560, 520, 480]), 400)).toBe(0);
  });

  it('stays when the finger turned back', () => {
    expect(swipeStep(swipe([600, 520, 440, 380, 400, 430, 460, 490], 60), 430)).toBe(0);
  });

  it('stays on a tap or a tiny move', () => {
    expect(swipeStep(swipe([600]), 10)).toBe(0);
    expect(swipeStep(swipe([600, 590, 580]), 40)).toBe(0);
  });
});

describe('short index', () => {
  it('follows the scroll position and never goes below the first short', () => {
    const start = reducer(undefined, { type: 'init' });
    expect(reducer(start, setShortIndex(3)).currentShortIndex).toBe(3);
    expect(reducer(start, setShortIndex(-1)).currentShortIndex).toBe(0);
    expect(reducer(reducer(start, setShortIndex(3)), nextShort(5)).currentShortIndex).toBe(4);
  });
});
