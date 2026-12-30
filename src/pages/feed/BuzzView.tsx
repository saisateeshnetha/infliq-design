/**
 * @module pages/feed/BuzzView.tsx
 * Feed, stories, and buzz view component (BuzzView).
 */
import { useMemo, useState } from 'react';
import { Bookmark, Heart } from 'lucide-react';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import {
  useSyncFeedLikeMutation,
  useSyncToggleSaveVideoMutation,
} from '@/services/api';
import { runOrUndo } from '@/utils/apiShapes';
import type { BuzzItem } from '@/types';
import { EmptyState } from '@/components/common';

/**
 * Figma Buzz mosaic: 31 columns wide, 8 rows (347px) per band. Bands repeat every 13 tiles:
 * tall + four small, tall + tall + two small, then wide + two stacked, then two halves.
 */
const BUZZ_TILES = [
  'row-span-4 sm:row-span-8 sm:col-[1/span_13]',
  'row-span-2 sm:row-span-4 sm:col-[14/span_9]',
  'row-span-2 sm:row-span-4 sm:col-[23/span_9]',
  'row-span-2 sm:row-span-4 sm:col-[14/span_9]',
  'row-span-2 sm:row-span-4 sm:col-[23/span_9]',
  'row-span-4 sm:row-span-8 sm:col-[1/span_13]',
  'row-span-4 sm:row-span-8 sm:col-[14/span_9]',
  'row-span-2 sm:row-span-4 sm:col-[23/span_9]',
  'row-span-2 sm:row-span-4 sm:col-[23/span_9]',
  'row-span-4 sm:row-span-8 sm:col-[1/span_18]',
  'row-span-2 sm:row-span-4 sm:col-[19/span_13]',
  'row-span-2 sm:row-span-4 sm:col-[19/span_13]',
];

interface BuzzViewProps {
  buzzItems: BuzzItem[];
}

export function BuzzView({ buzzItems }: BuzzViewProps) {
  const [lightboxIdx, setLightboxIdx] = useState(-1);
  const [activeCategory, setActiveCategory] = useState('All');
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [syncFeedLike] = useSyncFeedLikeMutation();
  const [syncToggleSave] = useSyncToggleSaveVideoMutation();

  const categories = useMemo(() => {
    const dynamic = Array.from(
      new Set(
        buzzItems
          .map((item) => item.category?.trim())
          .filter((c): c is string => Boolean(c))
      )
    );
    return dynamic.length > 0 ? ['All', ...dynamic] : ['All'];
  }, [buzzItems]);

  const effectiveCategory = categories.includes(activeCategory) ? activeCategory : 'All';

  const filteredItems = useMemo(() => {
    if (effectiveCategory === 'All') return buzzItems;
    return buzzItems.filter(
      (item) => (item.category || '').trim().toLowerCase() === effectiveCategory.toLowerCase()
    );
  }, [buzzItems, effectiveCategory]);

  if (buzzItems.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[776px] px-3 py-8 sm:px-5">
        <EmptyState
          title="No Buzz posts yet"
          description="Global Pulse visual highlights from creators will appear here."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[776px] px-3 py-4 sm:px-5 xl:max-w-none xl:px-0 xl:pt-[35px]">
      {categories.length > 1 && (
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeCategory === cat || (effectiveCategory === 'All' && cat === 'All')
                ? 'bg-[#5f03ff] text-white'
                : 'bg-[#f2f2f4] text-slate-700 hover:bg-black/10 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-[#2a2845]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      )}

      <div className="grid auto-rows-[78px] grid-flow-dense grid-cols-2 gap-1.5 sm:auto-rows-[37px] sm:grid-cols-[repeat(31,minmax(0,1fr))]">
        {filteredItems.map((item, idx) => {
          const liked = likedIds[item.id] ?? Boolean(item.liked);
          const saved = savedIds[item.id] ?? Boolean(item.saved);
          return (
            <div
              key={item.id}
              onClick={() => setLightboxIdx(idx)}
              className={`group relative overflow-hidden rounded-[21px] text-left transition hover:opacity-95 cursor-pointer ${
                BUZZ_TILES[idx % BUZZ_TILES.length]
              }`}
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.alt}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5f03ff]/15 to-[#3b82f6]/15 p-4 text-center">
                  <p className="line-clamp-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {item.alt || 'Buzz'}
                  </p>
                </div>
              )}
              <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = !liked;
                    setLikedIds((prev) => ({ ...prev, [item.id]: next }));
                    void runOrUndo(
                      syncFeedLike({ postId: item.id, unlike: !next }),
                      () => setLikedIds((prev) => ({ ...prev, [item.id]: !next })),
                      'Could not update your like'
                    );
                  }}
                  aria-label="Like buzz"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition cursor-pointer ${
                    liked ? 'text-[#ff049f]' : ''
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = !saved;
                    setSavedIds((prev) => ({ ...prev, [item.id]: next }));
                    void runOrUndo(
                      syncToggleSave({ videoId: item.id, unsave: !next }),
                      () => setSavedIds((prev) => ({ ...prev, [item.id]: !next })),
                      'Could not update saved posts',
                      next ? 'Saved from Buzz' : 'Removed from saved'
                    );
                  }}
                  aria-label="Save buzz"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition cursor-pointer ${
                    saved ? 'text-[#b794ff]' : ''
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                </button>
              </div>
              {item.alt && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100">
                  <p className="line-clamp-2 text-xs font-medium text-white">{item.alt}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Lightbox
        open={lightboxIdx >= 0}
        index={lightboxIdx}
        close={() => setLightboxIdx(-1)}
        slides={filteredItems.filter((item) => Boolean(item.image)).map((item) => ({ src: item.image, alt: item.alt }))}
      />
    </div>
  );
}
