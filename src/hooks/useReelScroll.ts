/**
 * @module hooks/useReelScroll.ts
 * Full-height, one-at-a-time vertical scrolling for short videos. The browser's own snap scrolling
 * moves the videos, so they follow the finger; this hook only keeps the current index in step.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/** Shortest time between two steps of a mouse wheel that keeps turning. */
const WHEEL_REPEAT_MS = 600;
/** A trackpad keeps sending events after the fingers lift; a pause this long ends the gesture. */
const WHEEL_QUIET_MS = 160;

export interface WheelState {
  lastEventAt: number;
  lastStepAt: number;
  lastSize: number;
}

/** Turns a stream of wheel events into single steps: 1 is next, -1 is previous, 0 is no step. */
export function wheelStep(state: WheelState, delta: number, now: number): -1 | 0 | 1 {
  const size = Math.abs(delta);
  const isNewGesture = now - state.lastEventAt > WHEEL_QUIET_MS;
  const isStillTurning = size >= 50 && size >= state.lastSize && now - state.lastStepAt > WHEEL_REPEAT_MS;
  state.lastEventAt = now;
  state.lastSize = size;
  if (size < 4 || !(isNewGesture || isStillTurning)) return 0;
  state.lastStepAt = now;
  return delta > 0 ? 1 : -1;
}

/** Shortest swipe, and slowest finger, that still means "show me the other video". */
const SWIPE_MIN_PX = 40;
const SWIPE_MIN_SPEED = 0.2;
/** The speed of a swipe is the speed over its last moments, so a finger that stopped has none. */
const SWIPE_RECENT_MS = 120;

export interface SwipePoint {
  y: number;
  at: number;
}

/** Direction of a finished swipe: 1 is next, -1 is previous, 0 means the finger had stopped or turned back. */
export function swipeStep(points: SwipePoint[], liftedAt: number): -1 | 0 | 1 {
  const last = points.at(-1);
  const recent = points.find((point) => liftedAt - point.at <= SWIPE_RECENT_MS);
  if (!last || !recent || recent === last) return 0;
  const moved = points[0].y - last.y;
  const speed = (recent.y - last.y) / Math.max(1, liftedAt - recent.at);
  if (Math.abs(moved) < SWIPE_MIN_PX || Math.abs(speed) < SWIPE_MIN_SPEED) return 0;
  if (Math.sign(moved) !== Math.sign(speed)) return 0;
  return moved > 0 ? 1 : -1;
}

interface ReelScrollOptions {
  scrollerRef: RefObject<HTMLElement | null>;
  /** Area that listens to the mouse wheel; wider than the video on a computer. */
  wheelRef: RefObject<HTMLElement | null>;
  ids: string[];
  index: number;
  onIndexChange: (index: number) => void;
  /** Off while a panel is open above the videos. */
  wheelEnabled: boolean;
}

export function useReelScroll({
  scrollerRef,
  wheelRef,
  ids,
  index,
  onIndexChange,
  wheelEnabled,
}: ReelScrollOptions) {
  /** Where a button, key or wheel step is heading; the videos passed on the way are ignored. */
  const targetRef = useRef<number | null>(null);
  const shownRef = useRef<{ id: string; index: number } | null>(null);
  const latest = useRef({ ids, index, onIndexChange });
  useLayoutEffect(() => {
    latest.current = { ids, index, onIndexChange };
  });

  const order = ids.join('|');
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    const list = order ? order.split('|') : [];
    if (!el || !el.clientHeight || !list.length) return;
    const shown = shownRef.current;
    // The server sent the list in a new order: stay on the video being watched.
    const movedTo = shown && shown.index === index && list[index] !== shown.id ? list.indexOf(shown.id) : -1;
    const next = movedTo >= 0 ? movedTo : index;
    shownRef.current = { id: list[next], index: next };
    const at = Math.round(el.scrollTop / el.clientHeight);
    if (at !== next) {
      const isNeighbour = shown !== null && movedTo < 0 && Math.abs(at - next) === 1;
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      targetRef.current = next;
      el.scrollTo({ top: next * el.clientHeight, behavior: isNeighbour && !calm ? 'smooth' : 'instant' });
    }
    if (next !== index) latest.current.onIndexChange(next);
  }, [index, order, scrollerRef]);

  const hasVideos = ids.length > 0;
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !hasVideos) return;
    let points: SwipePoint[] = [];
    let startIndex = 0;
    let swipe: { to: number; from: number } | null = null;
    const onScroll = () => {
      if (!el.clientHeight) return;
      const position = el.scrollTop / el.clientHeight;
      if (swipe) {
        // On a busy phone the browser sometimes misses the speed of a swipe and slides back. Finish it.
        const goesBack = Math.abs(swipe.to - position) > Math.abs(swipe.to - swipe.from) + 0.004;
        swipe.from = position;
        if (goesBack) {
          targetRef.current = swipe.to;
          el.scrollTo({ top: swipe.to * el.clientHeight, behavior: 'smooth' });
          if (swipe.to !== latest.current.index) latest.current.onIndexChange(swipe.to);
          swipe = null;
          return;
        }
      }
      if (targetRef.current !== null) {
        if (Math.abs(position - targetRef.current) < 0.02) targetRef.current = null;
        return;
      }
      const now = latest.current;
      const at = Math.min(now.ids.length - 1, Math.max(0, Math.round(position)));
      if (at !== now.index) now.onIndexChange(at);
    };
    /** A finger on the screen takes over from any movement still running. */
    const onTouch = (e: TouchEvent) => {
      targetRef.current = null;
      swipe = null;
      startIndex = latest.current.index;
      points = [{ y: e.touches[0].clientY, at: e.timeStamp }];
    };
    const onTouchMove = (e: TouchEvent) => {
      points.push({ y: e.touches[0].clientY, at: e.timeStamp });
    };
    const onTouchEnd = (e: TouchEvent) => {
      const step = e.touches.length ? 0 : swipeStep(points, e.timeStamp);
      const to = startIndex + step;
      if (step && to >= 0 && to < latest.current.ids.length) swipe = { to, from: el.scrollTop / el.clientHeight };
    };
    const onScrollEnd = () => {
      swipe = null;
      targetRef.current = null;
      onScroll();
    };
    // Turning the phone changes the height of every video.
    const resized = new ResizeObserver(() => {
      targetRef.current = null;
      el.scrollTo({ top: latest.current.index * el.clientHeight, behavior: 'instant' });
    });
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('scrollend', onScrollEnd);
    el.addEventListener('touchstart', onTouch, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    resized.observe(el);
    return () => {
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('scrollend', onScrollEnd);
      el.removeEventListener('touchstart', onTouch);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      resized.disconnect();
    };
  }, [hasVideos, scrollerRef]);

  useEffect(() => {
    const el = wheelRef.current;
    if (!el || !wheelEnabled || !hasVideos) return;
    const state: WheelState = { lastEventAt: -Infinity, lastStepAt: -Infinity, lastSize: 0 };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const now = latest.current;
      const isAtEnd = e.deltaY > 0 ? now.index >= now.ids.length - 1 : now.index <= 0;
      const step = wheelStep(state, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, e.timeStamp);
      if (isAtEnd) return;
      e.preventDefault();
      if (step) now.onIndexChange(now.index + step);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [hasVideos, wheelEnabled, wheelRef]);
}
