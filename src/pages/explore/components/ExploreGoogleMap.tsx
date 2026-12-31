/**
 * @module pages/explore/components/ExploreGoogleMap.tsx
 * Google map behind the Explore cards. With VITE_GOOGLE_MAPS_API_KEY, events sit at their own place on the map.
 * Without a working key it shows Google's plain embedded map, which cannot hold cards.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GoogleMap, OVERLAY_MOUSE_TARGET, OverlayViewF, useJsApiLoader } from '@react-google-maps/api';
import { LoaderCircle, LocateFixed, Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { ENV } from '@/config/env';
import { PulsePinCard } from '@/pages/explore/components/PulsePinCard';
import type { ExplorePin } from '@/types';

type Place = { lat: number; lng: number };

/** Same place and closeness as the map in Figma (Woodlands, Singapore). */
const START: Place = { lat: 1.437, lng: 103.798 };
const START_ZOOM = 14;
const NEAR_ZOOM = 14;
/** After this long without a map, offer to try again. */
const SLOW_MS = 12_000;

const DARK_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#2b3140' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9aa3b5' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a2030' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3a4152' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#141c2f' }] },
];

interface ExploreGoogleMapProps {
  pins: ExplorePin[];
  isDark: boolean;
  onSelect: (pin: ExplorePin) => void;
  onKeyFailed: () => void;
}

function MapButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-white text-black shadow-md dark:bg-[#111827] dark:text-white cursor-pointer"
    >
      {children}
    </button>
  );
}

function findMe(onFound: (place: Place) => void) {
  if (!navigator.geolocation) {
    toast.error('Location is not available in this browser');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => onFound({ lat: coords.latitude, lng: coords.longitude }),
    () => toast.error('Allow location access to see the map near you'),
    { timeout: 10_000 }
  );
}

/** Streets drawn in the colours of the map, so the page is not empty. Stays a moment longer, while Google fills in its map. */
function MapLoading({ done = false, onRetry }: { done?: boolean; onRetry?: () => void }) {
  return (
    <div
      className={`absolute inset-0 bg-[#e8eaed] dark:bg-[#1f2634] ${
        done ? 'pointer-events-none invisible opacity-0 transition-[opacity,visibility] delay-2000 duration-500' : ''
      }`}
    >
      <svg aria-hidden viewBox="0 0 760 950" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <path d="M0 0h330L210 90 90 170 0 260z" className="fill-[#a5dcee] dark:fill-[#141c2f]" />
        <path d="M0 640 170 600l190 70 60 280H0zM560 420l200-40v250l-150 20z" className="fill-[#c3efd3] dark:fill-[#25352f]" />
        <g fill="none" strokeLinecap="round" className="stroke-white dark:stroke-[#3a4152]">
          <path strokeWidth="14" d="M0 330 260 210 500 120 760 60M0 600l220-50 210 40 330-110M330 0l60 250-40 260 80 440" />
          <path strokeWidth="7" d="M120 280l60 290M250 215l70 320M500 120l60 300-60 170M640 90l-30 330 60 200M380 300l200 10 180-60M40 780l210-60 180 60 330-90M560 640l40 310M200 740l-40 210" />
        </g>
      </svg>
      <div
        role="status"
        className="absolute top-4 left-3 inline-flex h-9 items-center gap-2 rounded-[10px] bg-white px-3 text-[13px] font-medium text-black shadow-sm dark:bg-[#111827] dark:text-white"
      >
        {onRetry ? (
          <>
            The map did not load
            <button type="button" onClick={onRetry} className="font-bold text-[#5f03ff] dark:text-[#b794ff] cursor-pointer">
              Try again
            </button>
          </>
        ) : (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin text-[#5f03ff] dark:text-[#b794ff]" />
            Loading map…
          </>
        )}
      </div>
    </div>
  );
}

function EmbeddedMap({ isDark }: { isDark: boolean }) {
  const [view, setView] = useState({ ...START, zoom: START_ZOOM });
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const load = useCallback(() => {
    setAttempt((n) => n + 1);
    setStatus('loading');
  }, []);

  useEffect(() => {
    if (status !== 'loading') return;
    const timer = window.setTimeout(() => setStatus('failed'), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [status, attempt]);
  useEffect(() => {
    window.addEventListener('online', load);
    return () => window.removeEventListener('online', load);
  }, [load]);

  return (
    <>
      <iframe
        key={attempt}
        title="Google map"
        // Without a connection the browser puts its own error page in the frame, which also counts as loaded.
        onLoad={() => setStatus(navigator.onLine ? 'ready' : 'failed')}
        src={`https://www.google.com/maps?ll=${view.lat},${view.lng}&z=${view.zoom}&output=embed`}
        className={`h-full w-full border-0 ${isDark ? 'hue-rotate-180 invert-[0.88]' : ''}`}
      />
      <MapLoading done={status === 'ready'} onRetry={status === 'failed' ? load : undefined} />
      <div className="absolute right-[10px] bottom-[116px]">
        <MapButton
          label="Show my location"
          onClick={() =>
            findMe((me) => {
              setView({ ...me, zoom: NEAR_ZOOM });
              setStatus('loading');
            })
          }
        >
          <LocateFixed className="h-4 w-4" />
        </MapButton>
      </div>
    </>
  );
}

function InteractiveMap({ pins, isDark, onSelect, onKeyFailed }: ExploreGoogleMapProps) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'infliq-google-map',
    googleMapsApiKey: ENV.googleMapsApiKey,
    preventGoogleFontsLoading: true,
  });
  const map = useRef<google.maps.Map | null>(null);
  const failed = useRef(onKeyFailed);
  useEffect(() => {
    failed.current = onKeyFailed;
  }, [onKeyFailed]);

  // Google reports a refused key by calling this global.
  useEffect(() => {
    const page = window as Window & { gm_authFailure?: () => void };
    page.gm_authFailure = () => failed.current();
    return () => {
      delete page.gm_authFailure;
    };
  }, []);
  useEffect(() => {
    if (loadError) failed.current();
  }, [loadError]);

  const first = pins[0];
  const [start] = useState<Place>(() => (first ? { lat: first.lat ?? 0, lng: first.lng ?? 0 } : START));
  const firstId = first?.id;
  // Events arrive after the map, so move to the first one when it appears.
  useEffect(() => {
    if (!firstId || !map.current) return;
    const pin = pins.find((p) => p.id === firstId);
    if (pin) map.current.panTo({ lat: pin.lat ?? 0, lng: pin.lng ?? 0 });
    map.current.setZoom(NEAR_ZOOM);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstId]);

  if (!isLoaded) return <MapLoading />;
  const zoomBy = (step: number) => map.current?.setZoom((map.current.getZoom() ?? START_ZOOM) + step);

  return (
    <>
      <GoogleMap
        mapContainerClassName="h-full w-full"
        center={start}
        zoom={first ? NEAR_ZOOM : START_ZOOM}
        options={{ disableDefaultUI: true, clickableIcons: false, styles: isDark ? DARK_STYLE : [] }}
        onLoad={(m) => {
          map.current = m;
        }}
        onUnmount={() => {
          map.current = null;
        }}
      >
        {pins.map((pin) => (
          <OverlayViewF
            key={pin.id}
            position={{ lat: pin.lat ?? 0, lng: pin.lng ?? 0 }}
            mapPaneName={OVERLAY_MOUSE_TARGET}
            getPixelPositionOffset={(w, h) => ({ x: -w / 2, y: -h / 2 })}
          >
            <PulsePinCard pin={pin} onSelect={onSelect} />
          </OverlayViewF>
        ))}
      </GoogleMap>
      <div className="absolute right-4 bottom-6 flex flex-col gap-2">
        <MapButton
          label="Show my location"
          onClick={() =>
            findMe((me) => {
              map.current?.panTo(me);
              map.current?.setZoom(NEAR_ZOOM);
            })
          }
        >
          <LocateFixed className="h-4 w-4" />
        </MapButton>
        <MapButton label="Zoom in" onClick={() => zoomBy(1)}>
          <Plus className="h-4 w-4" />
        </MapButton>
        <MapButton label="Zoom out" onClick={() => zoomBy(-1)}>
          <Minus className="h-4 w-4" />
        </MapButton>
      </div>
    </>
  );
}

export function ExploreGoogleMap(props: ExploreGoogleMapProps) {
  const [keyFailed, setKeyFailed] = useState(false);
  if (!ENV.googleMapsApiKey || keyFailed) return <EmbeddedMap isDark={props.isDark} />;
  return (
    <InteractiveMap
      {...props}
      onKeyFailed={() => {
        setKeyFailed(true);
        props.onKeyFailed();
      }}
    />
  );
}
