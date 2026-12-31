/**
 * @module pages/feed/BuzzView.tsx
 * Feed, stories, and buzz view component (BuzzView).
 */
import { useMemo, useState, type CSSProperties } from 'react';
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

/** The Figma Buzz wall on its 761 px wide column: left, top, width and height of each tile. It starts again after 25 tiles. */
const BUZZ_TILES = [
  [0, 0, 307, 347],
  [313, 0, 220, 175],
  [539, 0, 221, 175],
  [313, 182, 220, 165],
  [539, 182, 221, 165],
  [0, 354, 307, 347],
  [313, 354, 220, 347],
  [539, 354, 221, 175],
  [539, 540, 221, 165],
  [0, 713, 437, 347],
  [445, 713, 315, 175],
  [445, 895, 315, 165],
  [0, 1069, 307, 347],
  [313, 1069, 220, 175],
  [539, 1069, 221, 175],
  [313, 1251, 447, 165],
  [0, 1423, 248, 451],
  [257, 1423, 249, 451],
  [515, 1423, 245, 451],
  [0, 1881, 313, 442],
  [323, 1884, 437, 439],
  [0, 2334, 307, 512],
  [314, 2334, 220, 258],
  [540, 2334, 221, 258],
  [314, 2603, 447, 243],
];
const WALL_HEIGHT = 2853;

/** A Figma length as a share of the column, so the wall keeps its shape on a narrower screen. */
const share = (px: number) => `${(px / 761) * 100}cqw`;

function buzzTile(index: number) {
  const [left, top, width, height] = BUZZ_TILES[index % BUZZ_TILES.length];
  return { left, top: top + Math.floor(index / BUZZ_TILES.length) * WALL_HEIGHT, width, height };
}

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

  const wallHeight = Math.max(0, ...filteredItems.map((_, i) => buzzTile(i).top + buzzTile(i).height));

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

      <div className="@container">
      <div
        style={{ '--wall': share(wallHeight) } as CSSProperties}
        className="relative grid auto-rows-[78px] grid-flow-dense grid-cols-2 gap-1.5 sm:block sm:h-(--wall)"
      >
        {filteredItems.map((item, idx) => {
          const tile = buzzTile(idx);
          const liked = likedIds[item.id] ?? Boolean(item.liked);
          const saved = savedIds[item.id] ?? Boolean(item.saved);
          return (
            <div
              key={item.id}
              onClick={() => setLightboxIdx(idx)}
              style={
                {
                  '--x': share(tile.left),
                  '--y': share(tile.top),
                  '--w': share(tile.width),
                  '--h': share(tile.height),
                } as CSSProperties
              }
              className={`group relative overflow-hidden rounded-[21px] text-left transition hover:opacity-95 sm:absolute sm:top-(--y) sm:left-(--x) sm:h-(--h) sm:w-(--w) cursor-pointer ${
                tile.height > 300 ? 'row-span-4' : 'row-span-2'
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
