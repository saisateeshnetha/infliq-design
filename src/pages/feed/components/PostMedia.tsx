/**
 * @module pages/feed/components/PostMedia.tsx
 * Photos of a feed post: carousel plus the desktop mosaic.
 */
import { useRef, useState, type CSSProperties } from 'react';
import { useSwipeable } from 'react-swipeable';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FeedPost } from '@/types';
import { feedFrameRatio } from '@/utils/feedVideo';

/** Shape of the phone photo frame in the Figma feed: a tall photo is cut to it, a wider one keeps its own shape. */
const PHONE_FRAME = 431 / 475;

/** Desktop photo mosaic from the Figma feed card: one tall photo plus up to four tiles. */
export function PostMosaic({ images, onClick }: { images: string[]; onClick: () => void }) {
  const shown = images.slice(0, 5);
  const columns =
    shown.length === 2
      ? 'grid-cols-2'
      : shown.length === 3
        ? 'grid-cols-[419fr_302fr]'
        : 'grid-cols-[294fr_212fr_212fr]';
  return (
    <div
      onClick={onClick}
      className={`mb-[18px] hidden h-[347px] w-full gap-1.5 sm:grid cursor-pointer ${columns} ${
        shown.length > 2 ? 'grid-rows-[175fr_166fr]' : ''
      }`}
    >
      {shown.map((src, i) => (
        <div
          key={`${src}-${i}`}
          className={`relative min-h-0 min-w-0 overflow-hidden rounded-[21px] bg-[#d9d9d9] dark:bg-[#1e293b] ${
            shown.length > 2 && (i === 0 || (i === 1 && shown.length === 4)) ? 'row-span-2' : ''
          }`}
        >
          <img
            src={src}
            alt=""
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="h-full w-full object-cover"
          />
          {i === 4 && images.length > 5 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-2xl font-bold text-white">
              +{images.length - 5}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** Soft dark fade over the top of a picture on phones. */
const PHONE_FADE =
  "max-sm:after:pointer-events-none max-sm:after:absolute max-sm:after:inset-x-0 max-sm:after:top-0 max-sm:after:h-[94px] max-sm:after:bg-linear-to-b max-sm:after:from-black/55 max-sm:after:to-transparent max-sm:after:content-['']";

export function PostMediaGrid({
  post,
  onOpenPostModal,
  onDoubleTapLike,
}: {
  post: FeedPost;
  onOpenPostModal: (post: FeedPost) => void;
  onDoubleTapLike: () => void;
}) {
  const imgs = (post.images || []).filter(Boolean);
  const [slideIdx, setSlideIdx] = useState(0);
  const [ratio, setRatio] = useState(PHONE_FRAME);
  const clickTimerRef = useRef<number | null>(null);

  const safeSlideIdx = imgs.length > 0 ? Math.min(slideIdx, imgs.length - 1) : 0;
  const goPrevSlide = () => setSlideIdx((i) => Math.max(0, i - 1));
  const goNextSlide = () => setSlideIdx((i) => Math.min(imgs.length - 1, i + 1));
  const swipeHandlers = useSwipeable({
    onSwipedLeft: goNextSlide,
    onSwipedRight: goPrevSlide,
    trackMouse: true,
    preventScrollOnSwipe: true,
  });

  const handleMediaClick = () => {
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      onDoubleTapLike();
      return;
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      onOpenPostModal(post);
    }, 220);
  };

  if (imgs.length === 0) {
    return null;
  }

  if (imgs.length === 1) {
    return (
      <div
        onClick={handleMediaClick}
        style={{ '--frame': ratio } as CSSProperties}
        className={`relative -mx-6 mb-[11px] flex aspect-(--frame) items-center justify-center overflow-hidden bg-[#f4f4f8] sm:@container sm:mx-0 sm:mb-[18px] sm:block sm:aspect-auto sm:rounded-[21px] dark:bg-[#121024] cursor-pointer ${PHONE_FADE}`}
      >
        <img
          src={imgs[0]}
          alt=""
          onLoad={(e) => setRatio(feedFrameRatio(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight, PHONE_FRAME))}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="h-full w-full object-cover transition duration-300 sm:h-auto sm:max-h-[109cqw]"
        />
      </div>
    );
  }

  return (
    <>
    <PostMosaic images={imgs} onClick={handleMediaClick} />
    <div
      {...swipeHandlers}
      onClick={handleMediaClick}
      className={`group relative -mx-6 mb-[11px] flex aspect-[431/475] sm:hidden items-center justify-center overflow-hidden bg-[#f4f4f8] dark:bg-[#121024] select-none cursor-pointer ${PHONE_FADE}`}
    >
      <img
        src={imgs[safeSlideIdx]}
        alt=""
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="h-full w-full object-cover transition duration-300"
      />

      {safeSlideIdx > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrevSlide();
          }}
          aria-label="Previous image"
          className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-black shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 hover:bg-white dark:bg-[#111827]/90 dark:text-white cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      {safeSlideIdx < imgs.length - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNextSlide();
          }}
          aria-label="Next image"
          className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-black shadow-md opacity-0 transition group-hover:opacity-100 hover:scale-105 hover:bg-white dark:bg-[#111827]/90 dark:text-white cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      <div className="absolute bottom-[15px] left-1/2 flex -translate-x-1/2 items-center gap-1">
        {imgs.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to image ${i + 1}`}
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx(i);
            }}
            className={`h-[7px] w-[7px] rounded-full transition cursor-pointer ${
              i === safeSlideIdx ? 'bg-white' : 'bg-white/50 hover:bg-white/80'
            }`}
          />
        ))}
      </div>
    </div>
    </>
  );
}
