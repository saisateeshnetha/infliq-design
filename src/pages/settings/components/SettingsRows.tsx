/**
 * @module pages/settings/components/SettingsRows.tsx
 * Switch, switch row and link row used by every settings page.
 */
import { ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`h-[26px] w-[46px] shrink-0 rounded-full p-0.5 transition cursor-pointer ${
        checked ? 'bg-[#5f03ff]' : 'bg-[#d4d4d8] dark:bg-slate-700'
      }`}
    >
      <span
        className={`block h-[22px] w-[22px] rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function ToggleRow({
  title,
  subtitle,
  checked,
  onChange,
}: {
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#ececf1] py-4 dark:border-white/10">
      <div>
        <p className="text-[14px] font-semibold text-black dark:text-white">{title}</p>
        <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">{subtitle}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

export function NavRow({
  title,
  subtitle,
  onClick,
  danger = false,
  expanded,
}: {
  title: string;
  subtitle: string;
  onClick: () => void;
  danger?: boolean;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 border-b border-[#ececf1] py-4 text-left transition hover:opacity-80 dark:border-white/10 cursor-pointer"
    >
      <div>
        <p
          className={`text-[14px] font-semibold ${
            danger ? 'text-[#e11d48]' : 'text-black dark:text-white'
          }`}
        >
          {title}
        </p>
        <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">{subtitle}</p>
      </div>
      {expanded === undefined ? (
        <ChevronRight className="h-4 w-4 shrink-0 text-[#8e8e93]" />
      ) : expanded ? (
        <ChevronUp className="h-4 w-4 shrink-0 text-[#5f03ff] dark:text-[#b794ff]" />
      ) : (
        <ChevronDown className="h-4 w-4 shrink-0 text-[#8e8e93]" />
      )}
    </button>
  );
}
