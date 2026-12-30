/**
 * @module utils/dateRange.ts
 * Date filter used on Global Pulse.
 */
export type DateRange = 'all' | 'today' | 'week';

/** "Week" is the calendar week, Monday to Sunday, in the user's own time zone. */
export function isInRange(timestamp: number | undefined, range: DateRange, now = new Date()): boolean {
  if (range === 'all') return true;
  if (!timestamp) return false;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + (range === 'week' ? 7 : 1));
  return timestamp >= start.getTime() && timestamp < end.getTime();
}
