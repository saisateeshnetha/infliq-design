/**
 * @module components/engagement/EngagementControlItems.tsx
 * Owner-only menu rows for hiding counts and turning comments off.
 */
import type { EngagementControls } from '@/types';

const ROWS: Array<{ key: keyof EngagementControls; on: string; off: string }> = [
  { key: 'hideLikeCount', on: 'Unhide like count', off: 'Hide like count' },
  { key: 'hideShareCount', on: 'Unhide share count', off: 'Hide share count' },
  { key: 'commentsDisabled', on: 'Turn on commenting', off: 'Turn off commenting' },
];

interface EngagementControlItemsProps {
  controls: EngagementControls;
  onToggle: (key: keyof EngagementControls) => void;
  className: string;
}

export function EngagementControlItems({ controls, onToggle, className }: EngagementControlItemsProps) {
  return ROWS.map((row) => (
    <button key={row.key} type="button" onClick={() => onToggle(row.key)} className={className}>
      {controls[row.key] ? row.on : row.off}
    </button>
  ));
}
