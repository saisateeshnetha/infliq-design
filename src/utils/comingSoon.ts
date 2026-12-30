/**
 * @module utils/comingSoon.ts
 * Non-intrusive "Coming Soon" toast notifier for Phase 2 & Phase 3 features during client demos.
 */
import toast from 'react-hot-toast';

const shownKeys = new Map<string, number>();
const COOLDOWN_MS = 4000;

export function notifyComingSoon(feature?: string): void {
  const key = feature || 'default';
  const now = Date.now();
  const last = shownKeys.get(key) ?? 0;
  if (now - last < COOLDOWN_MS) return;
  shownKeys.set(key, now);

  const label = feature
    ? `${feature} — Coming soon in Phase 2`
    : 'Coming soon in Phase 2';

  toast(label, {
    icon: '✨',
    duration: 2800,
    style: {
      borderRadius: '9999px',
      background: '#1e1b2e',
      color: '#ffffff',
      fontSize: '12.5px',
      fontWeight: 600,
      padding: '8px 16px',
    },
  });
}
