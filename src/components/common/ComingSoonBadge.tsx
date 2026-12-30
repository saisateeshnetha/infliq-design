/**
 * @module components/common/ComingSoonBadge.tsx
 * Marks features planned for Phase 2: chat, calls and live streaming.
 */
import { StatusBadge } from './StatusBadge';

export function ComingSoonBadge({ className }: { className?: string }) {
  return (
    <StatusBadge tone="brand" dot className={`shrink-0 whitespace-nowrap ${className ?? ''}`}>
      Coming Soon
    </StatusBadge>
  );
}
