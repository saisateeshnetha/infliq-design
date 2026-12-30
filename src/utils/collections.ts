/**
 * @module utils/collections.ts
 * Small helpers for lists.
 */

/** One entry per id: the first position is kept, the last value wins. */
export function uniqueById<T extends { id: string }>(items: T[]): T[] {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}
