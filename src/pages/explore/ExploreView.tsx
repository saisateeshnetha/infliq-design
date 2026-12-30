/**
 * @module pages/explore/ExploreView.tsx
 * Explore, global pulse map, and events view component (ExploreView).
 */
import { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { ENV } from '@/config/env';
import { EXPLORE_TABS } from '@/constants/explore';
import { FIGMA_ICONS } from '@/constants/media';
import type { ExplorePin, ExploreTabId, FeedPost, HashtagTrend, VerifiedPin } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { SMALL_BTN } from '@/components/common/ui';
import { CreateEventModal } from '@/pages/explore/components/CreateEventModal';
import { ExploreGoogleMap } from '@/pages/explore/components/ExploreGoogleMap';
import { PulsePinCard } from '@/pages/explore/components/PulsePinCard';
import { VerifiedPinCard } from '@/pages/explore/components/VerifiedPinCard';
import {
  PULSE_SPOTS,
  SPOT_CLASS,
  spotStyle,
  toScreens,
  VERIFIED_SPOTS,
} from '@/pages/explore/components/mapSpots';
import { HashtagPostsModal } from '@/pages/explore/components/HashtagPostsModal';
import { isInRange, type DateRange } from '@/utils/dateRange';

function TabIcon({ id, active }: { id: ExploreTabId; active: boolean }) {
  if (id === 'verified') {
    return active ? (
      <VerifiedBadge size={17} />
    ) : (
      <img src={FIGMA_ICONS.exploreVerifiedTab} alt="" className="h-[17px] w-[17px] opacity-70" />
    );
  }
  if (id === 'global-pulse') {
    return (
      <span
        className={`inline-flex h-[16px] w-[16px] items-center justify-center rounded-full border ${
          active ? 'border-[#5f03ff] bg-[#f2eefd]' : 'border-[#a6a6a6]/60 bg-white dark:bg-[#111827]'
        }`}
      >
        <span
          className={`h-[7px] w-[7px] rounded-full ${
            active ? 'bg-[#5f03ff]' : 'bg-[#a6a6a6]'
          }`}
        />
      </span>
    );
  }
  return (
    <FigmaIcon
      src={FIGMA_ICONS.exploreHashtagTab}
      mode="mask"
      className={`h-[15px] w-[15px] ${active ? 'text-[#5f03ff] dark:text-[#b794ff]' : 'text-[#a6a6a6]'}`}
    />
  );
}

/** One screen of map: everything between the tabs and the bottom of the window. */
const MAP_HEIGHT = 'h-[calc(100dvh-192px)] sm:h-[calc(100dvh-167px)]';

interface ExploreViewProps {
  activeTab: ExploreTabId;
  onSelectTab: (tab: ExploreTabId) => void;
  hashtagFilter: string;
  onSelectHashtagFilter: (filter: string) => void;
  globalPulsePins: ExplorePin[];
  verifiedPins: VerifiedPin[];
  filteredHashtags: HashtagTrend[];
  onSelectEvent: (ev: ExplorePin) => void;
  onSelectVerifiedPin: (pin: VerifiedPin) => void;
  onOpenPost?: (post: FeedPost) => void;
  isLoading?: boolean;
  isDark?: boolean;
}

export function ExploreView({
  activeTab,
  onSelectTab,
  hashtagFilter,
  onSelectHashtagFilter,
  globalPulsePins,
  verifiedPins,
  filteredHashtags,
  onSelectEvent,
  onSelectVerifiedPin,
  onOpenPost,
  isLoading = false,
  isDark = false,
}: ExploreViewProps) {
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const pulsePins = globalPulsePins.filter((pin) => isInRange(pin.timestamp, dateRange));
  // Events with a location sit at their place on the map; everything else is laid out over it.
  const [placesPins, setPlacesPins] = useState(Boolean(ENV.googleMapsApiKey));
  const hasPlace = (pin: ExplorePin) => placesPins && Boolean(pin.lat && pin.lng);
  const mapPins = activeTab === 'global-pulse' ? pulsePins.filter(hasPlace) : [];
  // The map takes over scrolling and dragging, so extra cards are paged instead of scrolled.
  const pulseScreens = toScreens(pulsePins.filter((pin) => !hasPlace(pin)), PULSE_SPOTS.length);
  const verifiedScreens = toScreens(verifiedPins, VERIFIED_SPOTS.length);
  const [shown, setShown] = useState<{ tab: ExploreTabId; screen: number }>({ tab: activeTab, screen: 0 });
  const screenCount = (activeTab === 'verified' ? verifiedScreens : pulseScreens).length;
  const screen = shown.tab === activeTab ? Math.max(0, Math.min(shown.screen, screenCount - 1)) : 0;
  const shownCount = activeTab === 'verified' ? verifiedPins.length : pulsePins.length;
  const [openTag, setOpenTag] = useState<HashtagTrend | null>(null);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const hashtagFilters = ['All', 'Technology', 'Design', 'Culture', 'Business'];

  return (
    <div className="mx-auto w-full max-w-[776px] px-3 pt-[1px] pb-2 sm:px-5 xl:max-w-none xl:px-0">
      {/* Explore Sub-Tabs: Verified | Global Pulse | Hashtags */}
      <div className="flex items-center justify-around max-sm:-mx-3 max-sm:h-[57px] max-sm:justify-between max-sm:border-t max-sm:border-black/10 max-sm:px-[30px] sm:mb-[27px] sm:border-b sm:border-black/20 dark:border-white/10">
        {EXPLORE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex items-center gap-1.5 text-[15px] leading-[21px] min-[380px]:text-[18px] sm:pb-[13px] sm:text-[16px] font-semibold transition cursor-pointer ${
                active
                  ? 'text-[#5f03ff] dark:text-[#b794ff]'
                  : 'text-[#8c8c8c] hover:text-black dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <span className="hidden sm:inline-flex">
                <TabIcon id={tab.id} active={active} />
              </span>
              <span>{tab.label}</span>
              {active && (
                <span className="hidden sm:block absolute inset-x-[-10px] -bottom-px h-[3px] rounded-full bg-[#5f03ff] dark:bg-[#b794ff]" />
              )}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1 & 2: MAP VIEWS (Global Pulse / Verified) ================= */}
      {(activeTab === 'global-pulse' || activeTab === 'verified') && (
        <div className="max-sm:-mx-3 max-sm:-mb-[104px] max-sm:min-h-[calc(100dvh-130px)] max-sm:pb-[62px] relative sm:min-h-[calc(100dvh-167px)] sm:rounded-[25px] bg-[#e6eef3] dark:bg-[#141c2f]">
          <div className={`absolute inset-x-0 top-0 overflow-hidden sm:rounded-[25px] ${MAP_HEIGHT}`}>
            <ExploreGoogleMap
              pins={mapPins}
              isDark={isDark}
              onSelect={onSelectEvent}
              onKeyFailed={() => setPlacesPins(false)}
            />
          </div>
          <div className={`pointer-events-none relative ${MAP_HEIGHT}`}>
            {activeTab === 'global-pulse' && (
              <label className="pointer-events-auto absolute top-4 right-3 z-20 inline-flex h-9 items-center gap-2 rounded-[10px] border border-black/15 bg-white px-3 text-[14px] font-medium text-black shadow-sm dark:border-white/15 dark:bg-[#111827] dark:text-white">
                <select
                  aria-label="Date"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as DateRange)}
                  className="bg-transparent outline-none cursor-pointer dark:[&>option]:bg-[#111827]"
                >
                  <option value="all">All dates</option>
                  <option value="today">Today</option>
                  <option value="week">This week</option>
                </select>
                <Calendar className="h-4 w-4 text-black dark:text-slate-200" />
              </label>
            )}

            {!isLoading && shownCount === 0 && (
              <div className="flex h-full items-center justify-center px-4">
                <EmptyState
                  title={activeTab === 'verified' ? 'No verified posts yet' : 'No events yet'}
                  description={
                    activeTab === 'global-pulse' && globalPulsePins.length > 0
                      ? 'Nothing on these dates. Try All dates.'
                      : 'New ones will show up here.'
                  }
                />
              </div>
            )}

            {activeTab === 'global-pulse' &&
              pulseScreens[screen]?.map((pin, i) => (
                <div key={pin.id} className={SPOT_CLASS} style={spotStyle(PULSE_SPOTS[i])}>
                  <PulsePinCard
                    pin={pin}
                    onSelect={onSelectEvent}
                    shape={PULSE_SPOTS[i].shape}
                    dateTag={PULSE_SPOTS[i].dateTag}
                  />
                </div>
              ))}

            {activeTab === 'verified' &&
              verifiedScreens[screen]?.map((pin, i) => (
                <div key={pin.id} className={SPOT_CLASS} style={spotStyle(VERIFIED_SPOTS[i])}>
                  <VerifiedPinCard pin={pin} onSelect={onSelectVerifiedPin} />
                </div>
              ))}

            {screenCount > 1 && (
              <div className="pointer-events-auto absolute bottom-12 left-1/2 z-20 flex -translate-x-1/2 max-sm:right-[58px] max-sm:left-auto max-sm:translate-x-0 items-center gap-1 rounded-full bg-white p-1 text-[13px] font-semibold whitespace-nowrap text-black shadow-md dark:bg-[#111827] dark:text-white">
                <button
                  type="button"
                  aria-label="Previous cards"
                  disabled={screen === 0}
                  onClick={() => setShown({ tab: activeTab, screen: screen - 1 })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full cursor-pointer disabled:cursor-default disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span aria-live="polite">
                  {screen + 1} of {screenCount}
                </span>
                <button
                  type="button"
                  aria-label="More cards"
                  disabled={screen === screenCount - 1}
                  onClick={() => setShown({ tab: activeTab, screen: screen + 1 })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full cursor-pointer disabled:cursor-default disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: HASHTAGS (LIVE PULSE) ================= */}
      {activeTab === 'hashtags' && (
        <div className="space-y-6 py-2">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-[0.12em] text-[#5f03ff] uppercase dark:text-[#b794ff]">
                LIVE PULSE
              </span>
            </div>
            <h2 className="mt-1 text-[26px] font-bold tracking-tight text-black dark:text-white">
              Hot right now
            </h2>

            {filteredHashtags.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {filteredHashtags.slice(0, 2).map((h, i) => (
                  <button
                    key={h.tag}
                    type="button"
                    onClick={() => setOpenTag(h)}
                    className="relative overflow-hidden rounded-[22px] p-6 text-left text-white shadow-lg cursor-pointer"
                    style={{
                      backgroundImage:
                        i === 0
                          ? 'linear-gradient(135deg, #5500e6 0%, #6d26f3 55%, #9b62ff 100%)'
                          : 'linear-gradient(135deg, #ff5d5b 0%, #ff7c64 55%, #ffa280 100%)',
                    }}
                  >
                    <span className="pointer-events-none absolute -top-5 right-4 select-none text-[116px] leading-none font-black text-white/10">
                      #
                    </span>
                    <span className="relative z-10 rounded-full bg-white/20 px-3 py-1 text-[10.5px] font-bold tracking-wide">
                      TRENDING #{i + 1}
                    </span>
                    <span className="relative z-10 mt-9 block text-[22px] font-bold tracking-tight">{h.tag}</span>
                    <span className="relative z-10 mt-2 flex items-center justify-between text-[12px] text-white/85">
                      <span>{h.category}</span>
                      <span>{h.views}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Trending Hashtags Leaderboard */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-black dark:text-white">
                Trending hashtags
              </h3>
              <button
                type="button"
                onClick={() => onSelectHashtagFilter('All')}
                className="text-[12.5px] font-semibold text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
              >
                View all
              </button>
            </div>

            <div className="no-scrollbar mb-4 flex gap-2.5 overflow-x-auto">
              {hashtagFilters.map((chip) => {
                const active = hashtagFilter === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onSelectHashtagFilter(chip)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-black text-white dark:bg-[#5f03ff]'
                        : 'bg-[#f2f2f4] text-[#4a4a4a] hover:bg-black/10 dark:bg-[#111827] dark:text-slate-300'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-black/5 rounded-[20px] border border-[#e8e8ee] bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#111827]">
              {filteredHashtags.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No trending hashtags in this category yet.
                </p>
              ) : (
              filteredHashtags.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setOpenTag(item)}
                  className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-black/[0.02] dark:hover:bg-white/5 cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-4 text-[13px] font-semibold text-[#8e8e93]">
                      {item.rank}
                    </span>
                    <span
                      style={item.color.startsWith('#') ? { backgroundColor: item.color } : undefined}
                      className={`inline-flex h-[42px] w-[42px] items-center justify-center rounded-[12px] text-[18px] font-bold text-white ${
                        item.color.startsWith('#') ? '' : item.color
                      }`}
                    >
                      #
                    </span>
                    <div>
                      <p className="text-[14.5px] font-bold text-black dark:text-white">
                        {item.tag}
                      </p>
                      <p className="text-[12px] text-[#8e8e93] dark:text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3.5 text-right">
                    <div>
                      <p className="text-[14px] font-bold text-black dark:text-white">
                        {item.views}
                      </p>
                      {item.growth && (
                        <p className="inline-flex items-center justify-end gap-1 text-[12px] font-semibold text-[#17a673]">
                          <span>↗</span> {item.growth}
                        </p>
                      )}
                    </div>
                    <span className="h-2 w-2 rounded-full bg-black/10 dark:bg-white/20" />
                  </div>
                </button>
              ))
              )}
            </div>
          </div>
        </div>
      )}
      {activeTab === 'global-pulse' && (
        <button type="button" onClick={() => setCreateEventOpen(true)} className={`${SMALL_BTN} max-sm:fixed max-sm:bottom-[calc(128px+env(safe-area-inset-bottom))] max-sm:left-4 max-sm:z-20 max-sm:bg-white max-sm:shadow-md sm:mt-3 dark:max-sm:bg-[#111827]`}>
          Create event
        </button>
      )}
      {createEventOpen && <CreateEventModal onClose={() => setCreateEventOpen(false)} />}
      {openTag && (
        <HashtagPostsModal
          tag={openTag.tag}
          initiallyFollowing={openTag.following}
          onClose={() => setOpenTag(null)}
          onOpenPost={onOpenPost}
        />
      )}
    </div>
  );
}
