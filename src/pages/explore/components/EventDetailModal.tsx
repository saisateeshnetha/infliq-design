/**
 * @module pages/explore/components/EventDetailModal.tsx
 * Explore, global pulse map, and events view component (EventDetailModal).
 */
import { useEffect, useState, type WheelEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useSwipeable } from 'react-swipeable';
import {
  X,
  Clock,
  Globe,
  Ticket,
  Info,
  MapPin,
  Users,
  Smile,
  Shield,
  DoorOpen,
  CheckCircle2,
  Star,
  Calendar,
  Search,
  ArrowUp,
  ArrowDown,
  Crosshair,
  Plus,
  Minus,
} from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { pick, type ApiRecord } from '@/utils/apiShapes';
import { MEDIA } from '@/constants/media';
import { useGetEventByIdQuery } from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import type { ExplorePin } from '@/types';

/** The cards behind the front one; the colour shows when there is no picture. */
const DECK_PEEKS = [
  { top: '-top-[113px] max-md:-top-12 [@media(max-height:999px)]:md:-top-24', fallback: 'bg-[#8fcbf0]' },
  { top: '-top-20 max-md:-top-8 [@media(max-height:999px)]:md:-top-16', fallback: 'bg-[#a3b1c6]' },
  { top: '-top-[42px] max-md:-top-4 [@media(max-height:999px)]:md:-top-8', fallback: 'bg-[#50a8e8]' },
];

interface EventDetailModalProps {
  event: ExplorePin | null;
  bookedEventId: string | null;
  onBookEvent: (id: string | null) => void;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  bookedEventId,
  onBookEvent,
  onClose,
}: EventDetailModalProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [deckIndex, setDeckIndex] = useState(0);
  const [deckDirection, setDeckDirection] = useState<1 | -1>(1);
  const [expandedAbout, setExpandedAbout] = useState(false);
  const [mapZoom, setMapZoom] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [eventQuery, setEventQuery] = useState('');
  const shouldReduceMotion = useReducedMotion();

  const stack = event?.stackImages?.length ? event.stackImages : event ? [event.image] : [];

  const cycleUp = () => {
    if (stack.length <= 1) return;
    setDeckDirection(-1);
    setDeckIndex((i) => (i - 1 + stack.length) % stack.length);
  };
  const cycleDown = () => {
    if (stack.length <= 1) return;
    setDeckDirection(1);
    setDeckIndex((i) => (i + 1) % stack.length);
  };

  const swipeHandlers = useSwipeable({
    onSwipedUp: cycleDown,
    onSwipedDown: cycleUp,
    trackMouse: true,
  });

  const handleWheelDeck = (e: WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 12) return;
    if (e.deltaY > 0) cycleDown();
    else cycleUp();
  };

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowUp') {
        setDeckDirection(-1);
        setDeckIndex((i) => (i - 1 + stack.length) % stack.length);
      }
      if (e.key === 'ArrowDown') {
        setDeckDirection(1);
        setDeckIndex((i) => (i + 1) % stack.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onClose, stack.length]);

  const { data: detail } = useGetEventByIdQuery(event?.id || '', { skip: !event?.isEvent });
  const attendees = pick(detail?.event as ApiRecord | undefined, 'attendeesCount', 'attendees_count');

  if (!event) return null;
  const isBooked = bookedEventId === event.id;
  const currentImg = stack[deckIndex % stack.length];

  return (
    <div className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#0b0f1a]">
      {/* Top Bar: Close X | Segmented Pill Filter | Avatar */}
      <div className="relative z-40 flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-5 pb-2 md:px-[22px] md:pt-6 md:absolute md:inset-x-0 md:top-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close event details"
          className="inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-white text-black shadow-md transition hover:scale-105 dark:bg-[#111827] dark:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="hidden h-[43px] items-center divide-x divide-[#e4e4ec] rounded-[10px] border border-[#d0d5dd] bg-white px-2 shadow-sm sm:flex lg:w-[604px] lg:px-0 lg:[&>div]:h-[30px] lg:[&>div]:py-0 lg:[&>div]:flex-none lg:[&>div:nth-child(1)]:w-[228px] lg:[&>div:nth-child(1)]:pr-3.5 lg:[&>div:nth-child(1)]:pl-5 lg:[&>div:nth-child(2)]:w-[176px] lg:[&>div:nth-child(2)]:pr-[19px] lg:[&>div:nth-child(3)]:w-[144px] lg:[&>div:nth-child(3)]:pr-[11px] lg:[&>div:nth-child(3)]:pl-2 dark:divide-white/10 dark:border-white/15 dark:bg-[#111827]">
          <div className="flex items-center flex-1 justify-between gap-2 px-3 py-1 text-[14px] font-medium whitespace-nowrap text-black dark:text-white">
            <span>San Francisco Bay Area</span>
            <MapPin className="h-4 w-4" />
          </div>
          <div className="flex items-center flex-1 justify-between gap-2 px-3 py-1 text-[14px] font-medium whitespace-nowrap text-black dark:text-white">
            <span>Event type</span>
            <Star className="h-4 w-4" />
          </div>
          <div className="flex items-center flex-1 justify-between gap-2 px-3 py-1 text-[14px] font-medium whitespace-nowrap text-black dark:text-white">
            {filterOpen ? (
              <input
                type="text"
                value={eventQuery}
                onChange={(e) => setEventQuery(e.target.value)}
                placeholder="Search venue..."
                className="w-28 bg-transparent text-[13px] text-black outline-none dark:text-white"
              />
            ) : (
              <span>Today</span>
            )}
            <Calendar className="h-4 w-4" />
          </div>
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            aria-label="Search event"
            className="px-2.5 py-1 text-black hover:text-[#5f03ff] dark:text-white cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        <img
          src={authUser?.avatar || defaultAvatar}
          alt={authUser?.name || authUser?.username || 'You'}
          className="h-[43px] w-[43px] rounded-full object-cover"
        />
      </div>

      {/* Main Split Area */}
      <div className="relative flex flex-1 min-h-0 flex-col md:flex-row overflow-y-auto md:overflow-hidden">
        {/* Left: Faded Map Background + Stacked Card Deck */}
        <div className="relative flex flex-1 flex-col items-center justify-center p-6 sm:p-8 md:w-1/2 md:flex-none md:pt-[92px] border-b md:border-b-0 md:border-r border-dashed border-[#d9d9d9] dark:border-white/15">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={MEDIA.explore.map}
              alt=""
              style={{ transform: `scale(${mapZoom})` }}
              className="h-full w-full object-cover opacity-20 grayscale transition-transform duration-300"
            />
          </div>

          <div className="relative z-10 flex flex-col items-center xl:left-[17px]">
            <div
              {...swipeHandlers}
              onWheel={handleWheelDeck}
              className="relative mt-12 w-[min(290px,calc(100vw-64px))] select-none sm:w-[340px] md:mt-24 md:w-[clamp(200px,min(36vw,(100dvh-300px)*0.75),397px)] [@media(min-height:1000px)]:md:mt-[145px]"
            >
              {/* The next cards of the deck, peeking behind front card */}
              {DECK_PEEKS.map(({ top, fallback }, i) => {
                const behind = stack.length > 1 ? stack[(deckIndex + DECK_PEEKS.length - i) % stack.length] : '';
                return (
                  <div
                    key={top}
                    className={`pointer-events-none absolute inset-x-0 h-24 overflow-hidden rounded-t-[36px] border-x-[5px] border-t-[5px] border-white shadow dark:border-[#1e293b] ${top} ${fallback}`}
                  >
                    {behind && <img src={behind} alt="" className="h-full w-full object-cover" />}
                  </div>
                );
              })}

              <div className="relative overflow-hidden rounded-[36px] border-[5px] border-white bg-white shadow-[0_4px_10px_rgba(0,0,0,0.25)] dark:border-[#1e293b]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={deckIndex}
                    initial={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0.65, y: deckDirection * 32, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0.5, y: deckDirection * -28, scale: 0.96 }
                    }
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.22, ease: 'easeOut' }}
                    className="relative"
                  >
                    {currentImg ? (
                      <img
                        src={currentImg}
                        alt={event.title}
                        className="aspect-[3/4] w-full md:aspect-[387/509] object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[3/4] w-full md:aspect-[387/509] items-center justify-center bg-gradient-to-br from-[#5f03ff] to-[#1b1035] p-6 text-center text-xl font-bold break-words text-white">
                        {event.title}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="absolute -top-5 left-8 z-10 -rotate-[24deg] overflow-hidden rounded-[10px] bg-white text-center shadow-md md:-top-8 md:dark:bg-[#111827]">
                <div className="bg-[#f45b5b] px-3.5 py-0.5 text-[15px] leading-5 font-bold text-white uppercase">
                  {event.month}
                </div>
                <div className="px-3.5 py-1 text-[20px] leading-6 font-extrabold text-black md:dark:text-white">
                  {event.day}
                </div>
              </div>
            </div>

            {/* 4 overlapping attendee avatars */}
            <div className="relative z-20 mt-6 flex -space-x-11 md:mt-[29px] md:-space-x-[43px]">
              {event.avatars.slice(0, 4).map((av, i) => (
                <img
                  key={i}
                  src={av}
                  alt=""
                  className="h-[72px] w-[72px] rounded-full border-[3px] border-white object-cover shadow-sm md:h-[86px] md:w-[86px] dark:border-[#1e293b]"
                />
              ))}
            </div>
          </div>

          {/* Edge Deck Up/Down Buttons */}
          <div className="hidden md:flex absolute top-1/2 right-0 z-30 -translate-y-1/2 flex-col gap-[31px]">
            <button
              type="button"
              onClick={cycleUp}
              aria-label="Previous card in deck"
              className="inline-flex h-[55px] w-[55px] items-center justify-center rounded-l-[12px] bg-white text-black shadow-[0_0_5px_rgba(0,0,0,0.2)] hover:text-[#5f03ff] dark:bg-[#1e293b] dark:text-white cursor-pointer"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={cycleDown}
              aria-label="Next card in deck"
              className="inline-flex h-[55px] w-[55px] items-center justify-center rounded-l-[12px] bg-white text-black shadow-[0_0_5px_rgba(0,0,0,0.2)] hover:text-[#5f03ff] dark:bg-[#1e293b] dark:text-white cursor-pointer"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
          </div>

          {/* Map Zoom Dock bottom-right of left column */}
          <div className="hidden md:flex absolute right-5 bottom-[clamp(16px,6.4dvh,71px)] z-20 flex-col overflow-hidden rounded-[10px] border border-[#e5e5ea] bg-white shadow-sm dark:border-white/15 dark:bg-[#111827]">
            <button
              type="button"
              onClick={() => setMapZoom(1)}
              aria-label="Center map"
              className="p-2 transition hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="border-t border-[#e5e5ea] p-2 transition hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="border-t border-[#e5e5ea] p-2 transition hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Event Metadata + Venue Card + Booking */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto md:w-1/2 md:flex-none px-6 py-6 md:pr-[52px] md:pb-8 md:pl-[47px] md:pt-[clamp(84px,15.13dvh,169px)]">
          <div className="w-full max-w-[765px] space-y-6 max-md:mx-auto md:space-y-0">
            <div>
              {currentImg && (
                <img
                  src={currentImg}
                  alt=""
                  className="mb-4 h-14 w-14 rounded-full border-2 border-white object-cover shadow-md md:mb-[19px] md:ml-[3px] md:h-[49px] md:w-[49px] md:border-4 dark:border-[#1e293b]"
                />
              )}
              <h2 className="text-[16px] leading-[21px] font-bold text-black dark:text-white">About Event</h2>
              <p className="mt-3 text-[15px] leading-[22px] whitespace-pre-line text-[#737373] md:mt-[15px] md:text-[16px] md:leading-[21px] md:text-[#666666] dark:text-slate-300">
                {event.description}
                {expandedAbout &&
                  ' Doors open with live creator sets, curated food stalls, and community photo walks throughout the venue.'}
              </p>
              <button
                type="button"
                onClick={() => setExpandedAbout((v) => !v)}
                className="mt-4 text-[15px] font-semibold md:mt-[19px] md:block md:text-[16px] md:leading-[21px] md:font-normal text-black hover:text-[#5f03ff] dark:text-white cursor-pointer"
              >
                {expandedAbout ? 'Show Less' : 'Read More'}
              </button>
            </div>

            <div className="md:pt-[21px]">
              <h3 className="mb-6 text-[16px] font-bold md:mb-[22px] md:leading-[21px] text-black dark:text-white">
                Things to Know
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6 text-[15px] text-[#333333] md:gap-x-0 md:gap-y-[26px] md:text-[16px] md:text-black xl:grid-cols-[365px_1fr] dark:text-slate-300">
                {(event.facts || [
                  { label: 'Duration 5 Hours', icon: 'clock' },
                  { label: 'Event will be in Hindi, English', icon: 'globe' },
                  { label: 'Ticket needed for ages 8 above', icon: 'ticket' },
                  { label: 'Entry allowed for ages 8 and above', icon: 'info' },
                  { label: 'Layout Outdoor', icon: 'map' },
                  { label: 'Seating arrangement standing', icon: 'users' },
                  { label: 'Kid Friendly', icon: 'smile' },
                  { label: 'Pets not allowed', icon: 'shield' },
                ]).map((f, idx) => (
                  <div key={idx} className="flex min-h-6 items-center gap-[22px] md:gap-6 xl:even:gap-4">
                    {f.icon === 'clock' && <Clock className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'globe' && <Globe className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'ticket' && <Ticket className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'info' && <Info className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'map' && <MapPin className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'users' && <Users className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'smile' && <Smile className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    {f.icon === 'shield' && <Shield className="h-[22px] w-[22px] shrink-0 text-[#8e8e93] md:h-6 md:w-6 md:text-black/40 md:dark:text-white/40" strokeWidth={1.5} />}
                    <span>{f.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:pt-[18px]">
              <h3 className="mb-2.5 text-[16px] font-bold md:mb-[7px] md:leading-[21px] text-black dark:text-white">More</h3>
              <div className="flex h-14 max-w-[405px] items-center rounded-[11px] border border-[#d4d3d3] bg-white px-[53px] text-[15px] md:text-[16px] font-medium text-black dark:border-white/15 dark:bg-[#111827] dark:text-white">
                Terms and conditions
              </div>
            </div>

            {/* Bordered Venue & Booking Card */}
            <div className="rounded-[8px] border border-[#e5e5ea] bg-white p-3.5 md:mt-[38px] md:rounded-[15px] md:border-[#e8e8e8] md:px-3 md:pt-4 md:pb-[15px] dark:border-white/15 dark:bg-[#111827]">
              <div className="space-y-2.5 md:space-y-5">
                <div className="flex items-center gap-[27px]">
                  <span className="inline-flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-[15px] border border-[#cccccc] dark:border-white/15">
                    <MapPin className="h-6 w-6 text-black dark:text-white" strokeWidth={1.5} />
                  </span>
                  <p className="max-w-[220px] text-[15px] md:pt-2 md:text-[16px] leading-[21px] font-semibold text-black dark:text-white">
                    {event.address}
                  </p>
                </div>
                <div className="flex items-center gap-[27px]">
                  <span className="inline-flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-[15px] border border-[#cccccc] dark:border-white/15">
                    <DoorOpen className="h-6 w-6 text-black dark:text-white" strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-black md:text-[16px] md:leading-[21px] dark:text-white">
                      {event.gatesOpen || 'Gates open at 4 AM'}
                    </p>
                    <p className="text-[14px] text-[#8e8e93] md:leading-[23px] md:font-medium md:text-[#838383]">View full schedule &amp; timeline</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#e5e5ea] pt-6 md:mt-[25px] md:pt-[37px] dark:border-white/10">
                <div className="md:-mt-2 md:self-start md:pl-0.5">
                  <span className="text-[32px] font-bold text-black md:text-[36px] md:leading-[43px] md:font-medium dark:text-white">
                    {event.price}
                  </span>{' '}
                  <span className="text-[14px] text-[#8e8e93]">onwards</span>
                </div>

                {attendees && (
                  <span className="text-[12px] text-[#8e8e93]">{attendees} attending</span>
                )}
                <button
                  type="button"
                  onClick={() => onBookEvent(isBooked ? null : event.id)}
                  className={`inline-flex h-[55px] min-w-[154px] items-center justify-center gap-2 rounded-[10px] px-7 text-[16px] font-medium text-white transition cursor-pointer ${
                    isBooked ? 'bg-emerald-600' : 'bg-[#5f03ff] hover:bg-[#4900cc]'
                  }`}
                >
                  {isBooked ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Booked · Cancel
                    </>
                  ) : (
                    'Book Event'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
