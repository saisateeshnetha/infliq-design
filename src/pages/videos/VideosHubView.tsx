/**
 * @module pages/videos/VideosHubView.tsx
 * Shorts and Vision video hub view component (VideosHubView).
 */
import type { useVideosController } from '@/hooks/controllers/useVideosController';
import { ShortsView } from '@/pages/videos/components/ShortsView';
import { VisionBrowseView } from '@/pages/videos/components/VisionBrowseView';
import { VisionWatchView } from '@/pages/videos/components/VisionWatchView';

function ShortsTabIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-[23px] w-[23px]" aria-hidden="true">
      <path d="M6.5 2.75H13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="10" cy="11.5" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.6 9.1L12.7 11.5L8.6 13.9V9.1Z" fill="currentColor" />
    </svg>
  );
}

function VisionTabIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-[23px] w-[23px]" aria-hidden="true">
      <rect x="2.25" y="3.25" width="15.5" height="13.5" rx="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.3 7.5L13 10L8.3 12.5V7.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

interface VideosHubViewProps {
  videos: ReturnType<typeof useVideosController>;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function VideosHubView({ videos, onOpenProfile }: VideosHubViewProps) {
  const isShorts = videos.mode === 'shorts';

  return (
    <div
      className={`w-full px-3 sm:px-5 ${
        isShorts ? 'pt-0 pb-4 xl:px-0' : 'pt-[14px] pb-4 md:pl-[34px] xl:pr-8'
      }`}
    >
      {/* Sub-header tabs: Shorts | Vision */}
      <div
        className={`flex items-center justify-between border-b dark:border-white/10 ${
          isShorts ? 'mx-auto mb-[9px] max-w-[776px] border-black/20 xl:max-w-none' : 'mb-6 border-[#f0f0f0]'
        }`}
      >
        <div
          className={`flex w-full items-center justify-around ${
            isShorts ? '' : 'mx-auto max-w-[540px] sm:justify-start sm:gap-[228px] md:mx-0 md:pl-[10px]'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              videos.setWatchingVideo(null);
              videos.setMode('shorts');
            }}
            className={`relative inline-flex items-center gap-2 pb-[13px] text-[16px] leading-[21px] font-medium transition cursor-pointer ${
              isShorts
                ? 'text-[#5f03ff] dark:text-[#b794ff]'
                : 'text-[#8c8c8c] hover:text-black dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <ShortsTabIcon />
            <span>Shorts</span>
            {isShorts && (
              <span className="absolute inset-x-[-14px] -bottom-px h-[3px] rounded-full bg-[#5f03ff] dark:bg-[#b794ff]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => videos.setMode('vision')}
            className={`relative inline-flex items-center gap-2 pb-[13px] text-[16px] leading-[21px] font-medium transition cursor-pointer ${
              !isShorts
                ? 'text-[#5f03ff] dark:text-[#b794ff]'
                : 'text-[#8c8c8c] hover:text-black dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <VisionTabIcon />
            <span>Vision</span>
            {!isShorts && (
              <span className="absolute inset-x-[-14px] -bottom-px h-[3px] rounded-full bg-[#5f03ff] dark:bg-[#b794ff]" />
            )}
          </button>
        </div>

        {!isShorts && (
          <p className="hidden lg:block shrink-0 pr-[104px] pb-3 text-[14px] text-[#737373] dark:text-slate-400">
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
