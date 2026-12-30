/**
 * @module hooks/useTimeSpentTracker.ts
 * Reports foreground usage to /api/users/me/time-spent once per visible minute.
 */
import { useEffect } from 'react';
import { ENV } from '@/config/env';
import { useLogTimeSpentMutation } from '@/services/api';

const REPORT_SECONDS = 60;

export function useTimeSpentTracker(isAuthenticated: boolean) {
  const [logTimeSpent] = useLogTimeSpentMutation();

  useEffect(() => {
    if (!isAuthenticated || ENV.useMockApi) return;
    let visibleSeconds = 0;
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      visibleSeconds += 5;
      if (visibleSeconds < REPORT_SECONDS) return;
      void logTimeSpent({ seconds: visibleSeconds });
      visibleSeconds = 0;
    }, 5_000);
    return () => clearInterval(timer);
  }, [isAuthenticated, logTimeSpent]);
}
