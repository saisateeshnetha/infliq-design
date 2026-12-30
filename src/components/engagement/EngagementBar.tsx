/**
 * @module components/engagement/EngagementBar.tsx
 * Shared application shell and layout component (EngagementBar).
 */
import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';

/**
 * Shared Figma engagement action bar reused across Feed cards, Shorts, and Post Detail modal.
 * @param {'horizontal' | 'vertical' | 'icons-only'} layout
 */
interface EngagementBarProps {
  likes?: number | string;
  liked?: boolean;
  saved?: boolean;
  commentsCount?: number;
  reposts?: number;
  shares?: number;
  /** Counts the post owner chose to hide; the buttons stay. */
  hideLikes?: boolean;
  hideShares?: boolean;
  hideComments?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onRepost?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onMore?: () => void;
  layout?: 'horizontal' | 'vertical' | 'icons-only';
  /** Vertical layout drawn over a photo or video, so icons stay white in both themes. */
  onMedia?: boolean;
}

export function EngagementBar({
  likes,
  liked = false,
  saved = false,
  commentsCount = 0,
  reposts,
  shares,
  hideLikes = false,
  hideShares = false,
  hideComments = false,
  onLike,
  onComment,
  onRepost,
  onShare,
  onSave,
  onMore,
  layout = 'horizontal',
  onMedia = false,
}: EngagementBarProps) {
  const [reposted, setReposted] = useState(false);
  const [shared, setShared] = useState(false);

  const handleRepost = () => {
    setReposted((r) => !r);
    onRepost?.();
  };

  const handleShare = () => {
    setShared((s) => !s);
    onShare?.();
  };

  const displayReposts =
    typeof reposts === 'number' ? reposts + (reposted ? 1 : 0) : reposts ?? (reposted ? 33 : 32);
  const displayShares =
    typeof shares === 'number' ? shares + (shared ? 1 : 0) : shares ?? (shared ? 45 : 44);

  const formattedLikes =
    typeof likes === 'number' && likes >= 1000
      ? `${(likes / 1000).toFixed(1)} K`
      : String(likes ?? '2.5 K');

  if (layout === 'icons-only') {
    return (
      <div className="flex items-center justify-around py-2">
        <button
          type="button"
          onClick={onLike}
          aria-label="Like"
          className={`inline-flex items-center justify-center p-1 transition active:scale-95 cursor-pointer ${
            liked ? 'text-[#ff049f]' : 'text-black dark:text-slate-100 hover:text-[#5f03ff]'
          }`}
        >
          <FigmaIcon
            src={liked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove}
            mode="mask"
            className="h-[26px] w-[20px]"
          />
        </button>
        <button
          type="button"
          onClick={onComment}
          aria-label="Comments"
          className="inline-flex items-center justify-center p-1 text-black transition active:scale-95 hover:text-[#5f03ff] dark:text-slate-100 cursor-pointer"
        >
          <FigmaIcon src={FIGMA_ICONS.commentsOutline} mode="mask" className="h-[23px] w-[23px]" />
        </button>
        <button
          type="button"
          onClick={handleRepost}
          aria-label="Repost"
          className={`inline-flex items-center justify-center p-1 transition active:scale-95 cursor-pointer ${
            reposted
              ? 'text-[#5f03ff] dark:text-[#b794ff]'
              : 'text-black hover:text-[#5f03ff] dark:text-slate-100'
          }`}
        >
          <FigmaIcon src={FIGMA_ICONS.splitRepost} mode="mask" className="h-[22px] w-[22px]" />
        </button>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share"
          className={`inline-flex items-center justify-center p-1 transition active:scale-95 cursor-pointer ${
            shared
              ? 'text-[#5f03ff] dark:text-[#b794ff]'
              : 'text-black hover:text-[#5f03ff] dark:text-slate-100'
          }`}
        >
          <FigmaIcon src={FIGMA_ICONS.reshare} mode="mask" className="h-[22px] w-[22px]" />
        </button>
      </div>
    );
  }

  const tone = onMedia
    ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]'
    : 'text-black dark:text-slate-100';

  if (layout === 'vertical') {
    return (
      <div className="flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onLike}
          aria-label="Like"
          className={`flex flex-col items-center gap-1 transition active:scale-95 hover:text-[#5f03ff] cursor-pointer ${tone}`}
        >
          <span className={liked ? 'text-[#ff049f]' : ''}>
            <FigmaIcon
              src={liked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove}
              mode="mask"
              className="h-[30px] w-[22px]"
            />
          </span>
          {!hideLikes && <span className="text-[12.5px] font-semibold">{formattedLikes}</span>}
        </button>
        <div className="h-px w-8 border-t border-dashed border-[#d9d9d9] dark:border-white/15" />
        <button
          type="button"
          onClick={onComment}
          aria-label="Comments"
          className={`flex flex-col items-center gap-1 transition active:scale-95 hover:text-[#5f03ff] cursor-pointer ${tone}`}
        >
          <FigmaIcon src={FIGMA_ICONS.commentsOutline} mode="mask" className="h-[25px] w-[25px]" />
          {!hideComments && <span className="text-[12.5px] font-semibold">{commentsCount}</span>}
        </button>
        <div className="h-px w-8 border-t border-dashed border-[#d9d9d9] dark:border-white/15" />
        <button
          type="button"
          onClick={handleRepost}
          className={`flex flex-col items-center gap-1 transition active:scale-95 cursor-pointer ${
            reposted
              ? 'text-[#5f03ff] dark:text-[#b794ff]'
              : `hover:text-[#5f03ff] ${tone}`
          }`}
        >
          <FigmaIcon src={FIGMA_ICONS.splitRepost} mode="mask" className="h-[23px] w-[23px]" />
          <span className="text-[12.5px] font-semibold">{displayReposts}</span>
        </button>
        <div className="h-px w-8 border-t border-dashed border-[#d9d9d9] dark:border-white/15" />
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share"
          className={`flex flex-col items-center gap-1 transition active:scale-95 cursor-pointer ${
            shared
              ? 'text-[#5f03ff] dark:text-[#b794ff]'
              : `hover:text-[#5f03ff] ${tone}`
          }`}
        >
          <FigmaIcon src={FIGMA_ICONS.reshare} mode="mask" className="h-[23px] w-[23px]" />
          {!hideShares && <span className="text-[12.5px] font-semibold">{displayShares}</span>}
        </button>
        <button
          type="button"
          onClick={onMore || onComment}
          aria-label="More options"
          className="mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full text-black transition hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
        >
          <span className="text-lg font-bold tracking-widest">...</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center divide-x divide-[#d0d0d0] dark:divide-white/10">
      <button
        type="button"
        onClick={onLike}
        aria-label="Like"
        className={`flex flex-1 items-center justify-center gap-2.5 py-1 text-[14px] font-bold transition active:scale-95 cursor-pointer ${
          liked
            ? 'text-[#ff049f]'
            : 'text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]'
        }`}
      >
        <FigmaIcon
          src={liked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove}
          mode="mask"
          className="h-[31px] w-[22px]"
        />
        {!hideLikes && <span>{formattedLikes}</span>}
      </button>

      <button
        type="button"
        onClick={onComment}
        aria-label="Comments"
        className="flex flex-1 items-center justify-center gap-2.5 py-1 text-[14px] font-bold text-black transition active:scale-95 hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa] cursor-pointer"
      >
        <FigmaIcon src={FIGMA_ICONS.commentsOutline} mode="mask" className="h-[26px] w-[26px]" />
        {!hideComments && <span>{commentsCount}</span>}
      </button>

      <button
        type="button"
        onClick={handleRepost}
        className={`flex flex-1 items-center justify-center gap-2.5 py-1 text-[14px] font-bold transition active:scale-95 cursor-pointer ${
          reposted
            ? 'text-[#5f03ff] dark:text-[#a78bfa]'
            : 'text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]'
        }`}
      >
        <FigmaIcon src={FIGMA_ICONS.splitRepost} mode="mask" className="h-[21px] w-[21px]" />
        <span>{displayReposts}</span>
      </button>

      <button
        type="button"
        onClick={handleShare}
        aria-label="Share"
        className={`flex flex-1 items-center justify-center gap-2.5 py-1 text-[14px] font-bold transition active:scale-95 cursor-pointer ${
          shared
            ? 'text-[#5f03ff] dark:text-[#a78bfa]'
            : 'text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]'
        }`}
      >
        <FigmaIcon src={FIGMA_ICONS.reshare} mode="mask" className="h-[21px] w-[21px]" />
        {!hideShares && <span>{displayShares}</span>}
      </button>

      {onSave && (
        <button
          type="button"
          onClick={onSave}
          aria-label={saved ? 'Unsave post' : 'Save post'}
          className={`flex items-center justify-center px-3 py-1.5 transition active:scale-95 cursor-pointer ${
            saved
              ? 'text-[#5f03ff] dark:text-[#b794ff]'
              : 'text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]'
          }`}
        >
          <Bookmark className={`h-[19px] w-[19px] ${saved ? 'fill-current' : ''}`} />
        </button>
      )}
    </div>
  );
}
