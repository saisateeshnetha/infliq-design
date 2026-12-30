/**
 * @module components/common/PhoneTopBar.tsx
 * Top bar of an inner page on a phone: round back button, title in the middle, one action on the right.
 */
import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';

/** Round grey button of the phone top bar. */
export const PHONE_BAR_BUTTON =
  'relative inline-flex h-[47px] w-[47px] shrink-0 items-center justify-center rounded-full bg-[#d5d5d5] text-black dark:bg-[#1e293b] dark:text-slate-100 cursor-pointer';

interface PhoneTopBarProps {
  title: string;
  onBack: () => void;
  /** Shown before the title, such as a profile photo. */
  image?: string;
  /** Shown under the title. */
  note?: ReactNode;
  action?: ReactNode;
  /** Lighter back button and smaller title, used one level deeper. */
  soft?: boolean;
}

export function PhoneTopBar({ title, onBack, image, note, action, soft }: PhoneTopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-black/10 bg-linear-to-b from-[#e9e9e9] to-white px-[23px] md:hidden dark:border-white/10 dark:from-[#111827] dark:to-[#0b0f1a]">
      <button type="button" onClick={onBack} aria-label="Back" className={`${PHONE_BAR_BUTTON} ${soft ? 'bg-[#efefef]! dark:bg-[#1e293b]!' : ''}`}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div className="flex min-w-0 items-center gap-2.5">
        {image && <img src={image} alt="" className="h-[52px] w-[52px] shrink-0 rounded-full object-cover" />}
        <div className="flex min-w-0 flex-col items-center">
          <h1 className={`max-w-full truncate text-[16px] leading-[26px] font-bold text-black dark:text-white ${
              soft ? 'min-[400px]:text-[18px]' : 'min-[400px]:text-[20px]'
            }`}>{title}</h1>
          {note}
        </div>
      </div>
      {action ?? <span className="w-[47px] shrink-0" />}
    </header>
  );
}
