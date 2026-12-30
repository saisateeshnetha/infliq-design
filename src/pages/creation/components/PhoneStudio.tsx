/**
 * @module pages/creation/components/PhoneStudio.tsx
 * Parts of the post studio that only the phone layout uses.
 */
import type { ReactNode } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { FIGMA_ICONS } from '@/constants/media';
import { FigmaIcon } from '@/components/common/FigmaIcon';

/** Round see-through button on top of the picture. */
export const PHONE_STUDIO_BUTTON =
  'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/20 text-white backdrop-blur-md cursor-pointer';

export type PhoneStudioTab = 'filters' | 'text' | 'audio' | 'image';

const TABS: ReadonlyArray<readonly [PhoneStudioTab, string, string]> = [
  ['filters', 'FILTERS', FIGMA_ICONS.studioFilters],
  ['text', 'TEXT', FIGMA_ICONS.studioText],
  ['audio', 'AUDIO', FIGMA_ICONS.studioAudio],
  ['image', 'IMAGE EDIT', FIGMA_ICONS.studioImageEdit],
];

const KINDS = [
  ['post', 'POST'],
  ['live', 'LIVE'],
  ['story', 'STORY'],
  ['short', 'SHORT'],
  ['hashtag', 'GHOST NOTE'],
  ['verified-voice', 'VERIFIED'],
] as const;

const PILL =
  'no-scrollbar flex h-[60px] shrink-0 items-center gap-[18px] overflow-x-auto rounded-full bg-[#d9d9d933] px-[18px] whitespace-nowrap text-white backdrop-blur-[27px]';

const item = (active: boolean) =>
  `inline-flex shrink-0 items-center gap-1.5 cursor-pointer ${active ? 'text-[16px] font-bold' : 'text-[14px] opacity-60'}`;

export function PhoneStudioBar({ title, left, right }: { title: string; left: ReactNode; right: ReactNode }) {
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between px-6 pt-7 pb-3">
      {left}
      <h1 className="text-[20px] leading-6 font-bold">{title}</h1>
      {right}
    </header>
  );
}

/** Bottom pill that switches between the editing tools. */
export function PhoneStudioTabs({ tab, onPick }: { tab: PhoneStudioTab; onPick: (tab: PhoneStudioTab) => void }) {
  return (
    <nav aria-label="Editing tools" className={`${PILL} justify-between`}>
      {TABS.map(([id, label, icon]) => (
        <button key={id} type="button" aria-pressed={tab === id} onClick={() => onPick(id)} className={item(tab === id)}>
          {tab === id && <FigmaIcon src={icon} mode="mask" className="h-5 w-5" />}
          {label}
        </button>
      ))}
    </nav>
  );
}

/** Bottom pill that picks what is being created. */
export function PhoneKindTabs({ kind, onPick }: { kind: string; onPick: (kind: string) => void }) {
  return (
    <nav aria-label="What to create" className={PILL}>
      {KINDS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={kind === id} onClick={() => onPick(id)} className={item(kind === id)}>
          {kind === id && <ImageIcon className="h-5 w-5" />}
          {label}
        </button>
      ))}
    </nav>
  );
}

interface PhoneSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function PhoneSlider({ label, value, min, max, onChange }: PhoneSliderProps) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider w-full"
    />
  );
}
