/**
 * @module hooks/useIsPhone.ts
 * True on screens narrower than a breakpoint, for pages with a separate phone layout.
 */
import { useSyncExternalStore } from 'react';

function makeHook(query: string) {
  const subscribe = (onChange: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  };
  return () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

export const useIsPhone = makeHook('(max-width: 767.98px)');

/** Same, for parts whose phone layout starts below the `sm` breakpoint. */
export const useIsSmallPhone = makeHook('(max-width: 639.98px)');
