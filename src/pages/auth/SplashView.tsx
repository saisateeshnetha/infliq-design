/**
 * @module pages/auth/SplashView.tsx
 * Opening screen with the app icon. Moves on by itself, or on tap.
 */
import { useEffect, useRef } from 'react';
import { BrandMark } from '@/components/common/BrandMark';

const STAY_MS = 1800;

interface SplashViewProps {
  onContinue: () => void;
}

export function SplashView({ onContinue }: SplashViewProps) {
  const next = useRef(onContinue);
  useEffect(() => {
    next.current = onContinue;
  }, [onContinue]);
  useEffect(() => {
    const timer = window.setTimeout(() => next.current(), STAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="flex min-h-dvh bg-white dark:bg-[#0b0f1a]">
      <button
        type="button"
        onClick={onContinue}
        aria-label="Enter INFLIQ"
        className="flex flex-1 items-center justify-center cursor-pointer"
      >
        <span className="scale-[1.2] [&>*]:rounded-[25px]">
          <BrandMark variant="app-icon" />
        </span>
      </button>
    </main>
  );
}
