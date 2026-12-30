/**
 * @module pages/settings/components/SettingsRows.tsx
 * Switch, switch row and link row used by every settings page.
 */
import { ChevronRight, ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react';

/** Shared look of one settings row. Phones use the taller, borderless rows of the mobile design. */
export const ROW =
  'flex w-full items-center justify-between gap-4 border-b border-[#ececf1] py-4 text-left dark:border-white/10 max-md:min-h-16 max-md:gap-3 max-md:border-0 max-md:py-2.5';
export const ROW_TITLE = 'block text-[14px] font-semibold max-md:leading-6 max-md:font-normal';
export const ROW_TEXT =
  'mt-0.5 block text-[12px] text-[#737373] dark:text-slate-400 max-md:leading-4 max-md:font-medium max-md:text-[#595959] max-md:dark:text-slate-400';
export const SEARCH_BOX =
  'flex h-[50px] items-center gap-3 rounded-[15px] border border-[#d0d5dd] px-4 dark:border-white/15 dark:bg-[#111827] max-md:h-12 max-md:border-[#efefef] max-md:bg-[#efefef] max-md:dark:border-white/15 max-md:dark:bg-[#111827]';

/** Page title of a settings page. Phones show their own, shorter heading under the top bar. */
export function SettingsHead({
  title,
  text,
  phoneTitle,
  phoneText,
}: {
  title: string;
  text: string;
  phoneTitle?: string;
  phoneText?: string;
}) {
  return (
    <>
      <div className="border-b border-[#ececf1] pb-4 max-md:hidden dark:border-white/10">
        <h1 className="text-[32px] font-bold tracking-tight text-black dark:text-white">{title}</h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">{text}</p>
      </div>
      {phoneTitle && <PhoneHead title={phoneTitle} text={phoneText ?? ''} />}
    </>
  );
}

export function PhoneHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="md:hidden">
      <p role="heading" aria-level={2} className="text-[18px] leading-6 font-bold text-black dark:text-white">
        {title}
      </p>
      <p className="mt-1.5 text-[14px] leading-6 text-[#595959] dark:text-slate-400">{text}</p>
    </div>
  );
}

/** Lilac message box with an icon, used on phones. */
export function InfoCard({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[15px] bg-[#f2eefd] p-4 text-left text-[14px] leading-6 dark:border dark:border-white/10 dark:bg-[#111827]">
      <Icon className="h-[22px] w-[22px] shrink-0 text-[#200e32] dark:text-[#b794ff]" />
      <div className="min-w-0">
        <p className="font-bold text-[#200e32] dark:text-[#c4b5fd]">{title}</p>
        <p className="mt-1 text-[#595959] dark:text-slate-300">{text}</p>
      </div>
    </div>
  );
}

/** Row icon, shown only on phones. */
export function RowIcon({ icon: Icon }: { icon?: LucideIcon }) {
  return Icon ? (
    <Icon strokeWidth={1.8} className="h-[22px] w-[22px] shrink-0 text-[#200e32] md:hidden dark:text-[#b794ff]" />
  ) : null;
}

export function RowChevron({ expanded }: { expanded?: boolean }) {
  if (expanded) return <ChevronUp className="h-4 w-4 shrink-0 text-[#5f03ff] max-md:h-[18px] max-md:w-[18px] dark:text-[#b794ff]" />;
  return (
    <>
      <ChevronRight
        className={`h-4 w-4 shrink-0 text-[#8e8e93] max-md:h-[18px] max-md:w-[18px] max-md:text-[#545f71] ${
          expanded === undefined ? '' : 'md:hidden'
        }`}
      />
      {expanded === false && <ChevronDown className="h-4 w-4 shrink-0 text-[#8e8e93] max-md:hidden" />}
    </>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`h-[26px] w-[52px] shrink-0 rounded-full p-0.5 transition cursor-pointer ${
        checked ? 'bg-[#5f03ff]' : 'bg-[#d4d4d8] dark:bg-slate-700'
      }`}
    >
      <span
        className={`block h-[22px] w-[27px] rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[21px]' : 'translate-x-0'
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
    <div className={ROW}>
      <div>
        <p className={`${ROW_TITLE} text-black dark:text-white`}>{title}</p>
        <p className={ROW_TEXT}>{subtitle}</p>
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
  icon,
  value,
}: {
  title: string;
  subtitle: string;
  onClick: () => void;
  danger?: boolean;
  expanded?: boolean;
  /** Phone only. */
  icon?: LucideIcon;
  /** Short current value beside the arrow, phone only. */
  value?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${ROW} transition hover:opacity-80 cursor-pointer`}
    >
      <RowIcon icon={icon} />
      <div className="min-w-0 flex-1">
        <p
          className={`${ROW_TITLE} ${
            danger ? 'text-[#e11d48]' : 'text-black dark:text-white'
          }`}
        >
          {title}
        </p>
        <p className={ROW_TEXT}>{subtitle}</p>
      </div>
      {value && (
        <span className="shrink-0 text-[12px] font-medium text-[#595959] md:hidden dark:text-slate-400">{value}</span>
      )}
      <RowChevron expanded={expanded} />
    </button>
  );
}
