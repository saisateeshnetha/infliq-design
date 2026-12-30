/**
 * @module pages/explore/components/ExploreGoogleMap.tsx
 * Google map behind the Explore cards. With VITE_GOOGLE_MAPS_API_KEY, events sit at their own place on the map.
 * Without a working key it shows Google's plain embedded map, which cannot hold cards.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GoogleMap, OVERLAY_MOUSE_TARGET, OverlayViewF, useJsApiLoader } from '@react-google-maps/api';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { ENV } from '@/config/env';
import { PulsePinCard } from '@/pages/explore/components/PulsePinCard';
import type { ExplorePin } from '@/types';

type Place = { lat: number; lng: number };

/** Same place and closeness as the map in Figma (Woodlands, Singapore). */
const START: Place = { lat: 1.437, lng: 103.798 };
const START_ZOOM = 14;
const NEAR_ZOOM = 14;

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

function EmbeddedMap({ isDark }: { isDark: boolean }) {
  const [view, setView] = useState({ ...START, zoom: START_ZOOM });
  return (
    <>
      <iframe
        title="Google map"
        src={`https://www.google.com/maps?ll=${view.lat},${view.lng}&z=${view.zoom}&output=embed`}
        className={`h-full w-full border-0 ${isDark ? 'hue-rotate-180 invert-[0.88]' : ''}`}
      />
      <div className="absolute right-[10px] bottom-[116px]">
        <MapButton label="Show my location" onClick={() => findMe((me) => setView({ ...me, zoom: NEAR_ZOOM }))}>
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

  if (!isLoaded) return null;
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
