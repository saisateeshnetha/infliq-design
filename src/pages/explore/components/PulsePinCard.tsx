/**
 * @module pages/explore/components/PulsePinCard.tsx
 * Picture card for a Global Pulse event or post on the Explore map. Several pictures fan out like a hand of cards.
 */
import type { CardShape, MapSpot } from '@/pages/explore/components/mapSpots';
import type { ExplorePin } from '@/types';

const SIZE: Record<CardShape, string> = {
  portrait: 'h-[127px] w-[99px]',
  tall: 'h-[160px] w-[104px]',
  wide: 'h-[84px] w-[128px]',
};
const FRAME = 'overflow-hidden rounded-[10px] border-[3px] border-white bg-white shadow-[0_4px_12px_rgb(0_0_0/0.3)] dark:border-[#1e293b] dark:bg-[#1e293b]';
const MAX_FAN = 4;

interface PulsePinCardProps {
  pin: ExplorePin;
  onSelect: (pin: ExplorePin) => void;
  shape?: MapSpot['shape'];
  dateTag?: MapSpot['dateTag'];
}

export function PulsePinCard({ pin, onSelect, shape = 'portrait', dateTag = 'left' }: PulsePinCardProps) {
  const pictures = pin.stackImages?.length ? pin.stackImages.slice(0, MAX_FAN) : [pin.image];
  const isFan = pictures.length > 1;
  const size = SIZE[isFan ? 'portrait' : shape];

  return (
    <button
      type="button"
      aria-label={pin.title}
      onClick={() => onSelect(pin)}
      className={`pointer-events-auto relative block origin-top-left cursor-pointer transition hover:z-30 hover:brightness-105 max-sm:scale-[0.68] ${size}`}
    >
      {pictures.map((src, i) => {
        const step = pictures.length - 1 - i;
        return (
          <span
            key={src || i}
            className={`absolute inset-0 origin-bottom-left ${FRAME}`}
            style={isFan ? { transform: `translate(${i * 9}px, ${i * 5}px) rotate(${i * 12 - 4}deg)` } : undefined}
          >
            {src ? (
              <img src={src} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-linear-to-br from-[#5f03ff] to-[#1b1035] p-2 text-center">
                <span className="line-clamp-3 text-[11px] font-semibold break-words text-white">{pin.title}</span>
              </span>
            )}
            {step === 0 && Boolean(pin.count) && (
              <span className="absolute right-1.5 bottom-1.5 inline-flex h-[27px] min-w-[27px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-black max-md:dark:bg-[#1e293b] max-md:dark:text-white">
                {pin.count}
              </span>
            )}
          </span>
        );
      })}

      <span
        className={`absolute -top-3 block w-[34px] overflow-hidden rounded-[6px] text-center shadow-sm ${
          dateTag === 'right' && !isFan ? 'left-[48%]' : 'left-[5px]'
        }`}
      >
        <span className="block bg-[#ff6b6b] text-[10.5px] leading-[16px] font-bold text-white uppercase">{pin.month}</span>
        <span className="block bg-white text-[12px] leading-[17px] font-bold text-black dark:bg-[#1e293b] dark:text-white">{pin.day}</span>
      </span>

      {pin.avatars.length > 0 && (
        <span className="absolute -bottom-5 -left-4 flex -space-x-5">
          {pin.avatars.slice(0, 5).map((src) => (
            <img key={src} src={src} alt="" className="h-[38px] w-[38px] rounded-full border-2 border-white object-cover dark:border-[#1e293b]" />
          ))}
        </span>
      )}
    </button>
  );
}
