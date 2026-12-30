/**
 * @module pages/auth/components/AuthSuccess.tsx
 * Short "done" screen after signing up or resetting a password. Moves on by itself, or on tap.
 */
import { useEffect, useRef } from 'react';
import { FIGMA_ICONS } from '@/constants/media';

const STAY_MS = 2500;

export function AuthSuccess({ message, onDone }: { message: string; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const timer = window.setTimeout(() => done.current(), STAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="flex min-h-dvh bg-white dark:bg-[#0b0f1a]">
      <button
        type="button"
        onClick={onDone}
        aria-label={`${message}. Continue to sign in`}
        className="flex flex-1 flex-col items-center justify-center cursor-pointer"
      >
        <img src={FIGMA_ICONS.successBadge} alt="" className="h-[109px] w-[109px]" />
        <span role="status" className="text-[16px] text-black dark:text-white">
          {message}
        </span>
      </button>
    </main>
  );
}
