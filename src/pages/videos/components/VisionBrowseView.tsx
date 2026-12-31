/**
 * @module pages/videos/components/VisionBrowseView.tsx
 * Shorts and Vision video hub view component (VisionBrowseView).
 */
import { useEffect, useMemo, useState } from 'react';
import { Check, MoreVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import defaultAvatar from '@/assets/default-avatar.svg';
import type { useVideosController } from '@/hooks/controllers/useVideosController';
import { scoreInterestCategories } from '@/utils/recommendation';
import { useAuxSessionStore } from '@/store/auxSessionStore';
import { EmptyState } from '@/components/common';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';

interface VisionBrowseViewProps {
  videos: ReturnType<typeof useVideosController>;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function VisionBrowseView({ videos, onOpenProfile }: VisionBrowseViewProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const setAiRecommendation = useAuxSessionStore((s) => s.setAiRecommendation);

  const topRecommendation = useMemo(() => {
    const scored = scoreInterestCategories(
      [0.9, 0.7, 0.4],
      [
        { category: 'Travel', vector: [0.95, 0.5, 0.2] },
        { category: 'Design', vector: [0.5, 0.9, 0.3] },
        { category: 'Technology', vector: [0.4, 0.6, 0.8] },
      ]
    );
    return scored[0];
  }, []);

  useEffect(() => {
    if (topRecommendation) {
      setAiRecommendation(true, topRecommendation.category);
    }
  }, [setAiRecommendation, topRecommendation]);
  return (
    <div className="md:pl-2">
      {/* Category Chips */}
      <div className="no-scrollbar flex items-center gap-3 overflow-x-auto md:h-9 md:items-start">
        {videos.visionCategories.map((cat) => {
          const active = videos.visionCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => videos.setVisionCategory(cat)}
              className={`inline-flex h-9 shrink-0 md:h-6 items-center gap-1.5 rounded-full px-4 text-[14px] leading-6 transition cursor-pointer ${
                active
                  ? 'bg-[#f2eefd] text-[#5f03ff] dark:bg-white dark:text-[#5f03ff]'
                  : 'bg-[#efefef] text-black hover:bg-black/10 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-white/10'
              }`}
            >
              {active && <Check className="h-3.5 w-3.5 md:-mx-0.5 md:h-[18px] md:w-[18px]" strokeWidth={2.5} />}
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-[27px] mb-6">
        <div>
          <h2 className="text-[20px] leading-7 font-bold text-black dark:text-white">Recommended for you</h2>
          <p className="mt-[5px] text-[14px] leading-6 text-[#595959] dark:text-slate-400">
            Fresh videos from creators you’ll love
          </p>
        </div>
        {topRecommendation && (
          <span className="sr-only">
            AI Pick: {topRecommendation.category} ({topRecommendation.confidence}%)
          </span>
        )}
      </div>

      {videos.filteredVisionVideos.length === 0 ? (
        <EmptyState
          title="No Vision videos yet"
          description="Long-form videos in this category will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
          {videos.filteredVisionVideos.map((v) => (
          <article
            key={v.id}
            onClick={() => videos.setWatchingVideo(v)}
            className="group cursor-pointer"
          >
            <div className="relative aspect-video overflow-hidden rounded-[15px] bg-gradient-to-br from-[#5f03ff]/15 to-[#3b82f6]/15 dark:from-[#5f03ff]/20 dark:to-[#16132b]">
              {v.thumbnail ? (
                <img
                  src={v.thumbnail}
                  alt={v.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-4 text-center">
                  <p className="line-clamp-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {v.title}
                  </p>
                </div>
              )}
              {(v.failed || v.duration) && (
                <span className="absolute right-2.5 bottom-2.5 inline-flex h-[25px] min-w-[55px] items-center rounded-[5px] bg-black px-[7px] text-[12px] font-medium text-white">
                  {v.failed ? 'Unavailable' : v.duration}
                </span>
              )}
            </div>

            <div className="mt-[13.5px] flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-[22px] max-sm:gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenProfile?.(v.creatorId || v.creator, v.creator);
                  }}
                  aria-label={`View ${v.creator} profile`}
                  className="mt-0.5 shrink-0 rounded-full cursor-pointer transition hover:opacity-80"
                >
                  <img
                    src={v.avatar || defaultAvatar}
                    alt={v.creator}
                    className="h-8 w-8 rounded-full object-cover bg-[#f2eefd] dark:bg-[#16132b]"
                  />
                </button>
                <div>
                  <h3 className="line-clamp-2 min-h-12 text-[18px] leading-6 font-bold max-sm:min-h-0 max-sm:text-[16px] text-black transition group-hover:text-[#5f03ff] dark:text-white dark:group-hover:text-[#b794ff]">
                    {v.title}
                  </h3>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProfile?.(v.creatorId || v.creator, v.creator);
                    }}
                    className="mt-[5px] flex items-center gap-1 text-[14px] leading-6 text-[#595959] transition hover:text-[#5f03ff] dark:text-slate-400 dark:hover:text-[#b794ff] cursor-pointer"
                  >
                    <span>{v.creator}</span>
                    {v.verified && <VerifiedBadge size={13} />}
                  </button>
                  <p className="-mt-px text-[14px] leading-6 text-[#595959] dark:text-slate-400">
                    {v.views} · {v.age}
                  </p>
                </div>
              </div>
              <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setOpenMenuId((cur) => (cur === v.id ? null : v.id))}
                  aria-label="Video options"
                  className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#595959] dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
                {openMenuId === v.id && (
                  <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-8 z-20 w-44 rounded-[12px] border border-black/10 bg-white p-1.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#111827]">
                    <button
                      type="button"
                      onClick={() => {
                        videos.toggleSaveVideo(v.id);
                        toast.success(videos.savedVideos[v.id] ? 'Removed from Watch Later' : 'Saved to Watch Later');
                        setOpenMenuId(null);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                    >
                      {videos.savedVideos[v.id] ? 'Remove from Watch Later' : 'Save to Watch Later'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`${window.location.origin}/videos?watch=${encodeURIComponent(v.id)}`);
                        toast.success('Video link copied');
                        setOpenMenuId(null);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                    >
                      Copy link
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
        </div>
      )}
    </div>
  );
}
