/**
 * @module pages/videos/VideosHubView.tsx
 * Shorts and Vision video hub view component (VideosHubView).
 */
import type { useVideosController } from '@/hooks/controllers/useVideosController';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { FIGMA_ICONS } from '@/constants/media';
import { ShortsView } from '@/pages/videos/components/ShortsView';
import { VisionBrowseView } from '@/pages/videos/components/VisionBrowseView';
import { VisionWatchView } from '@/pages/videos/components/VisionWatchView';

const PHONE_TAB =
  'max-sm:pointer-events-auto max-sm:pb-0 max-sm:text-[25px] max-sm:leading-[29px] max-sm:font-semibold';

interface VideosHubViewProps {
  videos: ReturnType<typeof useVideosController>;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function VideosHubView({ videos, onOpenProfile }: VideosHubViewProps) {
  const isShorts = videos.mode === 'shorts';
  /** On a phone the shorts fill the screen and the tabs lie on top of the video. */
  const isFullScreen = isShorts && (videos.isShortsLoading || Boolean(videos.currentShort));

  return (
    <div
      className={`w-full px-3 sm:px-5 ${
        isShorts ? 'pt-0 pb-4 xl:px-0' : 'max-sm:px-4 max-sm:pt-0 pt-[21px] pb-4 md:pl-[34px] xl:pr-8'
      }`}
    >
      {/* Sub-header tabs: Shorts | Vision */}
      <div
        className={`flex items-center justify-between border-b dark:border-white/10 ${
          isShorts
            ? 'mx-auto mb-[9px] max-w-[776px] border-black/20 xl:max-w-none xl:[@media(min-height:900px)]:relative xl:[@media(min-height:900px)]:z-[41] xl:[@media(min-height:900px)]:-mt-[9px]'
            : 'mb-6 border-[#efefef]'
        } ${
          isFullScreen
            ? 'max-sm:pointer-events-none max-sm:fixed max-sm:inset-x-0 max-sm:top-0 max-sm:z-[31] max-sm:mb-0 max-sm:border-0 max-sm:bg-linear-to-b max-sm:from-black/45 max-sm:to-transparent max-sm:pt-[calc(24px+env(safe-area-inset-top))] max-sm:pb-8'
            : 'max-sm:mb-0 max-sm:border-0 max-sm:pt-[calc(24px+env(safe-area-inset-top))] max-sm:pb-[22px]'
        }`}
      >
        <div
          className={`flex w-full items-center justify-around ${
            `max-sm:justify-center max-sm:gap-[17px] ${isShorts ? '' : 'mx-auto max-w-[540px] sm:justify-start sm:gap-[228px] md:mx-0 md:pl-4'}`
          }`}
        >
          <button
            type="button"
            onClick={() => {
              videos.setWatchingVideo(null);
              videos.setMode('shorts');
            }}
            className={`relative inline-flex items-center text-[16px] font-medium transition cursor-pointer ${
              isShorts ? 'gap-[5px] pb-[13px] leading-[21px] xl:-left-[26px]' : 'gap-3 leading-6 sm:pb-[22px]'
            } ${
              isShorts
                ? 'text-[#5f03ff] dark:text-[#b794ff]'
                : 'text-[#595959] hover:text-black dark:text-slate-400 dark:hover:text-white'
            } ${PHONE_TAB} ${isFullScreen ? 'max-sm:!text-white' : 'max-sm:!text-[#0d1117] dark:max-sm:!text-white'}`}
          >
            <span className="-my-[1.5px] flex h-6 w-6 items-center justify-center max-sm:hidden">
              <FigmaIcon src={FIGMA_ICONS.timerPlay} mode="mask" className="h-[22px] w-[19px]" />
            </span>
            <span className={isShorts ? undefined : 'max-sm:opacity-45'}>Shorts</span>
            {isShorts && (
              <span className="max-sm:hidden absolute inset-x-[-2px] -bottom-px h-[3px] rounded-t-full bg-[#5f03ff] dark:bg-[#b794ff]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              videos.setWatchingVideo(null);
              videos.setMode('vision');
            }}
            className={`relative inline-flex items-center text-[16px] font-medium transition cursor-pointer ${
              isShorts ? 'gap-[3px] pb-[13px] leading-[21px] xl:left-5' : 'gap-3 leading-6 sm:pb-[22px]'
            } ${
              !isShorts
                ? 'text-[#5f03ff] dark:text-[#b794ff]'
                : 'text-black/40 hover:text-black dark:text-slate-400 dark:hover:text-white'
            } ${PHONE_TAB} ${isFullScreen ? 'max-sm:!text-white' : 'max-sm:!text-[#0d1117] dark:max-sm:!text-white'}`}
          >
            <span className="-my-[1.5px] flex h-6 w-6 items-center justify-center max-sm:hidden">
              <FigmaIcon src={FIGMA_ICONS.playSquare} mode="mask" className="h-5 w-5" />
            </span>
            <span className={isShorts ? 'max-sm:opacity-50' : undefined}>Vision</span>
            {!isShorts && (
              <span className="max-sm:hidden absolute -bottom-px -left-2.5 h-[3px] w-[135px] bg-[#5f03ff] dark:bg-[#b794ff]" />
            )}
          </button>
        </div>

        {!isShorts && (
          <p className="hidden lg:block shrink-0 pr-[104px] pb-5 text-[14px] leading-6 text-[#595959] dark:text-slate-400">
            Longer stories. More to discover.
          </p>
        )}
      </div>

      {isShorts ? (
        <ShortsView videos={videos} onOpenProfile={onOpenProfile} />
      ) : videos.watchingVideo ? (
        <VisionWatchView
          key={videos.watchingVideo.id}
          videos={videos}
          onOpenProfile={onOpenProfile}
        />
      ) : (
        <VisionBrowseView videos={videos} onOpenProfile={onOpenProfile} />
      )}
    </div>
  );
}
