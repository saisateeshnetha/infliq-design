/**
 * @module hooks/useEscapeKey.ts
 * Closes the front dialog with the Escape key.
 */
import { useEffect, useRef } from 'react';

const openDialogs: symbol[] = [];

/** Only the last opened dialog reacts, so Escape never closes the window behind it as well. */
export function useEscapeKey(onEscape: () => void, active = true) {
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const me = Symbol('dialog');
    openDialogs.push(me);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing || openDialogs.at(-1) !== me) return;
      e.stopImmediatePropagation();
      latest.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      openDialogs.splice(openDialogs.indexOf(me), 1);
    };
  }, [active]);
}
