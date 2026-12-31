/**
 * @module components/engagement/EngagementBar.tsx
 * Shared application shell and layout component (EngagementBar).
 */
import { MoreHorizontal, MoreVertical } from 'lucide-react';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { useIsSmallPhone } from '@/hooks/useIsPhone';

/**
 * Shared Figma engagement action bar reused across Feed cards, Shorts, and Post Detail modal.
 * @param {'horizontal' | 'vertical' | 'icons-only'} layout
 */
interface EngagementBarProps {
  /** On the web, show only the icons in the horizontal bar. */
  iconsOnly?: boolean;
  likes?: number | string;
  liked?: boolean;
  commentsCount?: number;
  reposts?: number;
  reposted?: boolean;
  shares?: number;
  /** Counts the post owner chose to hide; the buttons stay. */
  hideLikes?: boolean;
  hideShares?: boolean;
  hideComments?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onRepost?: () => void;
  onShare?: () => void;
  onMore?: () => void;
  layout?: 'horizontal' | 'vertical' | 'icons-only';
  /** Vertical layout drawn over a photo or video, so icons stay white in both themes. */
  onMedia?: boolean;
}

/** One button of the row under a post: count beside the icon, or under it on a phone. */
const ACTION =
  'flex flex-1 items-center justify-center gap-2.5 py-1 text-[14px] font-bold max-sm:h-[37px] max-sm:min-w-0 max-sm:flex-[0_1_auto] max-sm:flex-col max-sm:justify-start max-sm:gap-[3px] max-sm:py-0 max-sm:text-[12px] max-sm:leading-4 max-sm:whitespace-nowrap';
/** Faint line between the Shorts buttons, only where they are spread out. */
const SHORT_DIVIDER =
  '[@media(min-height:1000px)]:relative [@media(min-height:1000px)]:after:absolute [@media(min-height:1000px)]:after:-bottom-[23px] [@media(min-height:1000px)]:after:h-px [@media(min-height:1000px)]:after:w-[51px] [@media(min-height:1000px)]:after:bg-linear-to-r [@media(min-height:1000px)]:after:from-transparent [@media(min-height:1000px)]:after:via-[#b3b3b3]/20 [@media(min-height:1000px)]:after:to-transparent';
/** Lines between the buttons that fade out at both ends. */
const FADING_LINES =
  '[&>button]:[border-image:linear-gradient(transparent,#b3b3b340_28%,#b3b3b3_56%,#b3b3b340_78%,transparent)_1]';
/** Phone widths of the four buttons, from the design. */
const PHONE_COLUMNS =
  'max-sm:[&>button:nth-child(1)]:basis-[74px] max-sm:[&>button:nth-child(2)]:basis-[70px] max-sm:[&>button:nth-child(3)]:basis-[76px] max-sm:[&>button:nth-child(4)]:basis-[76px] max-sm:[&>button:nth-child(4)]:border-r-0 max-sm:[&>button]:pr-0.5 max-sm:[&>button:nth-child(1)]:pr-1 max-sm:[&>button:nth-child(4)]:pr-[7px]';

/** Web places of the icons inside their columns, from the design; narrow columns keep room for the count. */
const WEB_COLUMNS =
  'sm:[&>button]:justify-start sm:[&>button]:pt-[7px] sm:[&>button:nth-child(1)]:gap-4 sm:[&>button:nth-child(2)]:gap-[11px] sm:[&>button:nth-child(3)]:gap-[11px] sm:[&>button:nth-child(4)]:gap-[5px] sm:[&>button:nth-child(1)]:pl-[min(25.8%,calc(100%-83px))] sm:[&>button:nth-child(2)]:pl-[min(33.8%,calc(100%-82px))] sm:[&>button:nth-child(3)]:pl-[min(35.7%,calc(100%-81px))] sm:[&>button:nth-child(4)]:pl-[min(44.4%,calc(100%-79px))]';

export function EngagementBar({
  likes = 0,
  liked = false,
  commentsCount = 0,
  reposts = 0,
  reposted = false,
  shares = 0,
  hideLikes = false,
  hideShares = false,
  hideComments = false,
  onLike,
  onComment,
  onRepost,
  onShare,
  onMore,
  layout = 'horizontal',
  onMedia = false,
  iconsOnly = false,
}: EngagementBarProps) {
  const isPhone = useIsSmallPhone();
  const formattedLikes =
    typeof likes === 'number' && likes >= 1000
      ? `${(likes / 1000).toFixed(1)} K`
      : String(likes);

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
          onClick={onRepost}
          aria-pressed={reposted}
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
          onClick={onShare}
          aria-label="Share"
          className="inline-flex items-center justify-center p-1 transition active:scale-95 cursor-pointer text-black hover:text-[#5f03ff] dark:text-slate-100"
        >
          <FigmaIcon src={FIGMA_ICONS.reshare} mode="mask" className="h-[22px] w-[22px]" />
        </button>
      </div>
    );
  }

  if (layout === 'vertical' && onMedia) {
    const actions = [
      {
        label: 'Like',
        icon: liked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove,
        size: 'h-[27px] w-[20px]',
        count: hideLikes ? null : formattedLikes,
        onClick: onLike,
        tint: liked ? 'text-[#ff049f]' : '',
      },
      {
        label: 'Comments',
        icon: FIGMA_ICONS.commentsOutline,
        size: 'h-[23px] w-[23px]',
        count: hideComments ? null : commentsCount,
        onClick: onComment,
        tint: '',
      },
      {
        label: 'Repost',
        icon: FIGMA_ICONS.splitRepost,
        size: 'h-[20px] w-[20px]',
        count: reposts,
        onClick: onRepost,
        tint: reposted ? 'text-[#b794ff]' : '',
        pressed: reposted,
      },
      {
        label: 'Share',
        icon: FIGMA_ICONS.reshare,
        size: 'h-[20px] w-[23px]',
        count: hideShares ? null : shares,
        onClick: onShare,
        tint: '',
      },
    ];
    return (
      <div className="flex w-[61px] flex-col items-center text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            aria-label={action.label}
            aria-pressed={action.pressed}
            className={`flex min-h-[68px] w-full flex-col items-center justify-center gap-1 transition active:scale-95 cursor-pointer ${action.tint}`}
          >
            <span className="flex h-[27px] items-center">
              <FigmaIcon src={action.icon} mode="mask" className={action.size} />
            </span>
            {action.count !== null && (
              <span className="text-[15px] leading-[18px] font-extrabold text-white">{action.count}</span>
            )}
          </button>
        ))}
        <button
          type="button"
          onClick={onMore}
          aria-label="More options"
          className="flex h-11 w-full items-center justify-center cursor-pointer"
        >
          <MoreVertical className="h-[27px] w-[27px] fill-current stroke-[2.5]" />
        </button>
      </div>
    );
  }

  const tone = 'text-black dark:text-slate-100';

  if (layout === 'vertical') {
    return (
      <div className="flex flex-col items-center gap-[clamp(14px,3.6dvh,44px)]">
        <button
          type="button"
          onClick={onLike}
          aria-label="Like"
          className={`${SHORT_DIVIDER} flex flex-col items-center gap-0.5 transition active:scale-95 hover:text-[#5f03ff] cursor-pointer ${tone}`}
        >
          <span className={`flex h-9 items-center ${liked ? 'text-[#ff049f]' : ''}`}>
            <FigmaIcon
              src={liked ? FIGMA_ICONS.fingerLoveActive : FIGMA_ICONS.fingerLove}
              mode="mask"
              className="h-[32px] w-[23px]"
            />
          </span>
          {!hideLikes && <span className="text-[16px] leading-[21px] font-bold">{formattedLikes}</span>}
        </button>
        <button
          type="button"
          onClick={onComment}
          aria-label="Comments"
          className={`${SHORT_DIVIDER} flex flex-col items-center gap-0.5 transition active:scale-95 hover:text-[#5f03ff] cursor-pointer ${tone}`}
        >
          <span className="flex h-9 items-start">
            <FigmaIcon src={FIGMA_ICONS.commentsOutline} mode="mask" className="h-[32px] w-[32px]" />
          </span>
          {!hideComments && <span className="text-[16px] leading-[21px] font-bold">{commentsCount}</span>}
        </button>
        <button
          type="button"
          onClick={onRepost}
          aria-pressed={reposted}
          aria-label="Repost"
          className={`${SHORT_DIVIDER} flex flex-col items-center gap-0.5 transition active:scale-95 cursor-pointer ${
            reposted
              ? 'text-[#5f03ff] dark:text-[#b794ff]'
              : `hover:text-[#5f03ff] ${tone}`
          }`}
        >
          <span className="flex h-9 items-center">
            <FigmaIcon src={FIGMA_ICONS.repostBold} mode="mask" className="h-[23px] w-[23px]" />
          </span>
          <span className="text-[16px] leading-[21px] font-bold">{reposts}</span>
        </button>
        <button
          type="button"
          onClick={onShare}
          aria-label="Share"
          className={`flex flex-col items-center gap-0.5 transition active:scale-95 cursor-pointer hover:text-[#5f03ff] ${tone}`}
        >
          <FigmaIcon src={FIGMA_ICONS.reshare} mode="mask" className="h-9 w-9" />
          {!hideShares && <span className="text-[16px] leading-[21px] font-bold">{shares}</span>}
        </button>
        <button
          type="button"
          onClick={onMore}
          aria-label="More options"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full [@media(min-height:1000px)]:mt-[17px] text-black transition hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
        >
          <MoreHorizontal className="h-7 w-7" strokeWidth={2.5} />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center ${FADING_LINES} ${PHONE_COLUMNS} ${
        iconsOnly
          ? 'divide-x divide-[#d0d0d0] md:justify-between md:divide-x-0 md:[&>button]:h-[50px] md:[&>button]:w-[50px] md:[&>button]:flex-none md:[&>button>span:nth-child(2)]:hidden md:[&>button:first-child]:rounded-full md:[&>button:first-child]:bg-[#f7f7f7] dark:divide-white/10 md:dark:[&>button:first-child]:bg-white/10'
          : 'divide-x divide-[#d0d0d0] max-sm:-mx-6 sm:grid sm:grid-cols-[163fr_210fr_190fr_162fr] sm:[&>button]:h-[37px] dark:divide-white/10 ' + WEB_COLUMNS
      }`}
    >
      <button
        type="button"
        onClick={onLike}
        aria-label="Like"
        className={`${ACTION} sm:gap-[13px] transition active:scale-95 cursor-pointer ${
          liked
            ? 'text-[#ff049f]'
            : 'text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]'
        }`}
      >
        <FigmaIcon
          src={
            liked
              ? FIGMA_ICONS.fingerLoveActive
              : isPhone
                ? FIGMA_ICONS.fingerLoveLinePhone
                : FIGMA_ICONS.fingerLoveLine
          }
          mode="mask"
          className="h-[31px] w-[22px] max-sm:h-[23px] max-sm:w-[16.4px]"
        />
        {!hideLikes && <span>{formattedLikes}</span>}
      </button>

      <button
        type="button"
        onClick={onComment}
        aria-label="Comments"
        className={`${ACTION} text-black transition active:scale-95 hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa] cursor-pointer`}
      >
        <FigmaIcon src={FIGMA_ICONS.commentsOutline} mode="mask" className="h-[26px] w-[26px] max-sm:h-[23px] max-sm:w-[23px]" />
        {!hideComments && <span>{commentsCount}</span>}
      </button>

      <button
        type="button"
        onClick={onRepost}
        aria-pressed={reposted}
        aria-label="Repost"
        className={`${ACTION} transition active:scale-95 cursor-pointer ${
          reposted
            ? 'text-[#5f03ff] dark:text-[#a78bfa]'
            : 'text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]'
        }`}
      >
        <FigmaIcon
          src={isPhone ? FIGMA_ICONS.splitRepostPhone : FIGMA_ICONS.splitRepost}
          mode="mask"
          className="h-[23px] w-[25px] max-sm:-mt-0.5 max-sm:-ml-0.5 max-sm:h-[25px] max-sm:w-[25px]"
        />
        <span>{reposts}</span>
      </button>

      <button
        type="button"
        onClick={onShare}
        aria-label="Share"
        className={`${ACTION} sm:gap-[5px] transition active:scale-95 cursor-pointer text-black hover:text-[#5f03ff] dark:text-slate-100 dark:hover:text-[#a78bfa]`}
      >
        <FigmaIcon src={FIGMA_ICONS.reshare} mode="mask" className="h-[29px] w-[29px] max-sm:-mt-0.5 max-sm:-mb-px max-sm:h-[26px] max-sm:w-[26px]" />
        {!hideShares && <span>{shares}</span>}
      </button>

      {onMore && (
        <button
          type="button"
          onClick={onMore}
          aria-label="Post options"
          className="mr-[6px] ml-auto border-l-0! pr-0! flex h-8 w-8 shrink-0 items-center justify-center text-black dark:text-slate-100 cursor-pointer"
        >
          <MoreVertical className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
