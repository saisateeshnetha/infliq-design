/**
 * @module pages/explore/components/ExploreGoogleMap.tsx
 * Google map with a pin for each event that has coordinates. Needs VITE_GOOGLE_MAPS_API_KEY.
 */
import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api';
import { ENV } from '@/config/env';
import type { ExplorePin } from '@/types';

const MAP_OPTIONS = { streetViewControl: false, mapTypeControl: false, clickableIcons: false };

export function ExploreGoogleMap({
  pins,
  onSelect,
}: {
  pins: ExplorePin[];
  onSelect: (pin: ExplorePin) => void;
}) {
  const { isLoaded } = useJsApiLoader({
    id: 'infliq-google-map',
    googleMapsApiKey: ENV.googleMapsApiKey,
    preventGoogleFontsLoading: true,
  });
  const located = pins.map((pin) => ({ pin, position: { lat: pin.lat ?? 0, lng: pin.lng ?? 0 } }));
  if (!isLoaded || located.length === 0) return null;

  return (
    <GoogleMap
      mapContainerClassName="h-[420px] w-full"
      center={located[0].position}
      zoom={11}
      options={MAP_OPTIONS}
    >
      {located.map(({ pin, position }) => (
        <MarkerF key={pin.id} position={position} title={pin.title} onClick={() => onSelect(pin)} />
      ))}
    </GoogleMap>
  );
}
