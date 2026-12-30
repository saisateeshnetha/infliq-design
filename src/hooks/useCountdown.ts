/**
 * @module hooks/useCountdown.ts
 * Counts whole seconds down to zero, for buttons that must wait before being used again.
 */
import { useEffect, useState } from 'react';

export function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return [left, setLeft] as const;
}
