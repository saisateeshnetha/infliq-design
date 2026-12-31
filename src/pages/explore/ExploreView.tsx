/**
 * @module pages/explore/ExploreView.tsx
 * Explore, global pulse map, and events view component (ExploreView).
 */
import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { ENV } from '@/config/env';
import { EXPLORE_TABS } from '@/constants/explore';
import { FIGMA_ICONS } from '@/constants/media';
import type { ExplorePin, ExploreTabId, FeedPost, HashtagTrend, VerifiedPin } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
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
import { formatTimeAgo } from '@/utils/apiShapes';
import { isInRange, type DateRange } from '@/utils/dateRange';

/** Where the design places each tab, a little left of an even spread. */
const TAB_SHIFT: Partial<Record<ExploreTabId, string>> = {
  verified: 'xl:-left-[19px]',
  'global-pulse': 'xl:-left-[25px]',
  hashtags: 'xl:-left-[33px]',
};

/** How far the line under the open tab reaches past its text. */
const TAB_LINE: Partial<Record<ExploreTabId, string>> = {
  verified: 'left-0 -right-[9px]',
  'global-pulse': '-left-0.5 -right-1.5',
  hashtags: '-left-2.5 -right-6',
};

function TabIcon({ id, active }: { id: ExploreTabId; active: boolean }) {
  if (id === 'verified') {
    return (
      <img
        src={active ? FIGMA_ICONS.exploreVerifiedTabActive : FIGMA_ICONS.exploreVerifiedTab}
        alt=""
        className="-mr-0.5 h-[25px] w-[25px]"
      />
    );
  }
  if (id === 'global-pulse') {
    return (
      <span
        className={`inline-flex h-[19px] w-[19px] items-center justify-center rounded-full border ${
          active ? 'border-[#b083ff]' : 'border-[#a6a6a6]/60'
        }`}
      >
        <span
          className={`h-[13px] w-[13px] rounded-full border bg-clip-content p-[2px] ${
            active ? 'border-[#a069ff] bg-[#5f03ff]' : 'border-[#a6a6a6]/60 bg-[#a6a6a6]'
          }`}
        />
      </span>
    );
  }
  return (
    <FigmaIcon
      src={FIGMA_ICONS.exploreHashtagTab}
      mode="mask"
      className={`h-[17px] w-[17px] ${active ? 'text-[#5f03ff] dark:text-[#b794ff]' : 'text-[#a6a6a6]'}`}
    />
  );
}

/** Gradients of the hashtag tiles, in the order of the design. */
const TAG_COLORS = [
  '#5f03ff, #a585ff',
  '#ff506b, #ff9966',
  '#007aff, #5fb0ff',
  '#17a673, #6cd6a5',
  '#ff9f0a, #ffc06a',
];

/** One screen of map: everything between the tabs and the bottom of the window. */
const MAP_HEIGHT = 'h-[calc(100dvh-192px)] sm:h-[min(calc(100dvh-167px),1400px)]';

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
  const isMapTab = activeTab !== 'hashtags';
  // Once opened, the map stays loaded behind the Hashtags tab.
  const [mapOpened, setMapOpened] = useState(isMapTab);
  if (isMapTab && !mapOpened) setMapOpened(true);
  const [openTag, setOpenTag] = useState<HashtagTrend | null>(null);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [openedAt] = useState(() => new Date().toISOString());
  const updatedLabel = formatTimeAgo(openedAt).toLowerCase();
  const hashtagFilters = ['All', 'Technology', 'Design', 'Culture', 'Business'];

  return (
    <div className="mx-auto w-full max-w-[776px] px-3 pt-[1px] pb-2 sm:px-5 xl:max-w-none xl:px-0">
      {/* Explore Sub-Tabs: Verified | Global Pulse | Hashtags */}
      <div className={`flex items-center justify-around ${activeTab === 'hashtags' ? 'sm:mb-[22px]' : 'sm:mb-[27px]'} max-sm:-mx-3 max-sm:h-[57px] max-sm:justify-between max-sm:border-t max-sm:border-black/10 max-sm:px-[30px] sm:border-b sm:border-black/20 dark:border-white/10`}>
        {EXPLORE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex items-center gap-1.5 text-[15px] leading-[21px] min-[380px]:text-[18px] sm:pb-[13px] sm:text-[16px] font-semibold transition cursor-pointer ${TAB_SHIFT[tab.id] ?? ''} ${
                active
                  ? 'text-[#5f03ff] sm:font-bold dark:text-[#b794ff]'
                  : 'text-[#8c8c8c] sm:font-medium sm:text-black/40 hover:text-black dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <span className="hidden h-[21px] items-center sm:inline-flex">
                <TabIcon id={tab.id} active={active} />
              </span>
              <span>{tab.label}</span>
              {active && (
                <span className={`hidden sm:block absolute ${TAB_LINE[tab.id] ?? 'inset-x-0'} -bottom-px h-[3px] rounded-t-full bg-[#5f03ff] dark:bg-[#b794ff]`} />
              )}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1 & 2: MAP VIEWS (Global Pulse / Verified) ================= */}
      {mapOpened && (
        <div className={`${isMapTab ? '' : 'hidden'} max-sm:-mx-3 max-sm:-mb-[104px] max-sm:min-h-[calc(100dvh-130px)] max-sm:pb-[62px] relative sm:min-h-[min(calc(100dvh-167px),1400px)] sm:rounded-[25px] bg-[#e6eef3] dark:bg-[#141c2f]`}>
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
                <CalendarDays className="h-[18px] w-[18px] text-black dark:text-slate-200" />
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
                    size={PULSE_SPOTS[i].size}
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
        <div className="px-[3px] pt-[2px] pb-6 sm:-mr-[2px] sm:pr-0 sm:pl-[2px] [font-family:Inter,var(--font-sans)] tracking-normal">
          <p className="text-[12px] leading-[18px] tracking-[1.92px] text-[#5f03ff] uppercase dark:text-[#b794ff]">Live pulse</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <h2 className="text-[32px] leading-10 tracking-[-1.12px] text-[#0a0a0a] dark:text-white">Hot right now</h2>
            <p className="text-[13px] leading-5 text-black/40 dark:text-white/50">Updated {updatedLabel}</p>
          </div>

          {filteredHashtags.length > 0 && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredHashtags.slice(0, 2).map((h, i) => (
                <button
                  key={h.tag}
                  type="button"
                  onClick={() => setOpenTag(h)}
                  className="relative h-[164px] overflow-hidden rounded-[26px] px-5 text-left text-white shadow-[0_14px_35px_#5f03ff26] cursor-pointer"
                  style={{ backgroundImage: `linear-gradient(156deg, ${TAG_COLORS[i]})` }}
                >
                  <span className="pointer-events-none absolute -top-8 right-[-22px] text-[116px] leading-none font-bold text-white/10">
                    #
                  </span>
                  <span className="absolute top-6 rounded-full bg-white/20 px-3 py-1.5 text-[11px] leading-[16.5px] tracking-[1.32px] uppercase">
                    Trending #{i + 1}
                  </span>
                  <span className="absolute inset-x-5 top-[86px] block truncate text-[21px] leading-[31.5px] tracking-[-0.525px]">
                    {h.tag}
                  </span>
                  <span className="absolute inset-x-5 top-[122px] flex items-center justify-between text-[12px] leading-[18px] text-white/75">
                    <span>{h.category}</span>
                    <span>{h.views}</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-9 flex items-center justify-between">
            <h3 className="text-[21px] leading-8 tracking-[-0.525px] text-[#0a0a0a] dark:text-white">Trending hashtags</h3>
            <button
              type="button"
              onClick={() => onSelectHashtagFilter('All')}
              className="text-[13px] leading-5 text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-2">
            {hashtagFilters.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onSelectHashtagFilter(chip)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] leading-[19.5px] transition cursor-pointer ${
                  hashtagFilter === chip
                    ? 'bg-black text-white dark:bg-[#5f03ff]'
                    : 'bg-[#f3f3f3] text-black/55 hover:bg-black/10 dark:bg-[#111827] dark:text-slate-300'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="mt-3 overflow-hidden rounded-[24px] border border-black/[0.07] bg-white dark:border-white/10 dark:bg-[#111827]">
            {filteredHashtags.length === 0 && (
              <p className="px-5 py-8 text-center text-[13px] text-black/55 dark:text-slate-400">
                No trending hashtags in this category yet.
              </p>
            )}
            {filteredHashtags.map((item, i) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => setOpenTag(item)}
                className="flex h-[81px] w-full items-center gap-3 border-black/[0.06] px-5 text-left not-last:border-b hover:bg-black/[0.02] dark:border-white/10 dark:hover:bg-white/5 cursor-pointer"
              >
                <span className="w-5 text-center text-[13px] text-black/30 dark:text-white/40">{item.rank}</span>
                <span
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[22px] text-white shadow-[0_1px_3px_rgb(0_0_0/0.1)]"
                  style={{ backgroundImage: `linear-gradient(135deg, ${TAG_COLORS[i % TAG_COLORS.length]})` }}
                >
                  #
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] leading-[22.5px] tracking-[-0.225px] text-[#0a0a0a] dark:text-white">
                    {item.tag}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] leading-[18px] text-black/40 dark:text-slate-400">
                    {item.subtitle}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[13px] leading-[19.5px] text-[#0a0a0a] dark:text-white">{item.views}</span>
                  {item.growth && <span className="mt-0.5 block text-[11px] text-[#17a673]">↗ {item.growth}</span>}
                </span>
                <span className="ml-1 h-2 w-2 shrink-0 rounded-full bg-black/10 dark:bg-white/20" />
              </button>
            ))}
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
