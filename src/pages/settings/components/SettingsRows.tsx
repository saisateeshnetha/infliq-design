/**
 * @module pages/settings/components/SettingsRows.tsx
 * Switch, switch row and link row used by every settings page.
 */
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/** One row with a switch. `--row` sets its height on the web. */
export const ROW =
  'flex w-full items-center justify-between gap-3 text-left min-h-16 py-2.5 md:min-h-[var(--row,88px)] md:gap-4 md:border-b md:border-[#d9d9d9] md:py-0 dark:border-white/15';
export const ROW_TITLE = 'block text-[14px] leading-6 font-normal md:text-[16px] md:font-medium';
export const ROW_TEXT =
  'mt-0.5 block text-[12px] leading-4 font-medium text-[#595959] md:mt-1.5 md:text-[14px] md:leading-6 md:font-normal dark:text-slate-400';
export const GROUP_TITLE = 'text-[20px] leading-7 font-bold text-black dark:text-white';
export const FOOTNOTE = 'text-[12px] leading-4 font-medium text-[#595959] dark:text-slate-400';
export const SEARCH_BOX =
  'flex h-12 items-center gap-2.5 rounded-[15px] border border-[#efefef] bg-[#efefef] px-3.5 md:h-[55px] md:border-[#d9d9d9] md:bg-white dark:border-white/10 dark:bg-[#1e293b]';
export const SEARCH_ICON = 'h-5 w-5 shrink-0 text-[#545f71] md:h-6 md:w-6 md:text-[#200e32] dark:text-slate-400';
export const SEARCH_INPUT =
  'w-full bg-transparent text-[14px] outline-none placeholder:text-[#545f71] md:text-[16px] md:font-medium md:placeholder:text-[#595959] dark:placeholder:text-slate-400';
const BUTTON =
  'inline-flex h-[55px] shrink-0 items-center justify-center px-6 text-[16px] leading-6 font-medium transition max-md:w-full md:min-w-[208px] disabled:opacity-60 cursor-pointer';
export const PRIMARY_BUTTON = `${BUTTON} rounded-[10px] bg-[#5f03ff] text-white hover:bg-[#4900cc]`;
export const SECONDARY_BUTTON = `${BUTTON} rounded-[30px] border border-[#d9d9d9] text-black hover:border-[#5f03ff] dark:border-white/10 dark:bg-[#1e293b] dark:text-white`;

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
      <div className="border-b border-[#d9d9d9] pb-4 max-md:hidden dark:border-white/15">
        <h1 className="text-[32px] leading-10 font-bold text-black dark:text-white">{title}</h1>
        <p className="mt-2 text-[14px] leading-6 text-[#595959] dark:text-slate-400">{text}</p>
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

/** Arrow of the design; it turns down while the row is open. */
export function RowChevron({ expanded }: { expanded?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`h-[18px] w-[18px] shrink-0 text-[#545f71] transition-transform md:h-6 md:w-6 dark:text-slate-300 ${
        expanded ? 'rotate-90' : ''
      }`}
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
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
      className={`h-[26px] w-[52px] shrink-0 rounded-full p-0.5 transition md:h-[31px] md:w-[66px] cursor-pointer ${
        checked ? 'bg-[#5f03ff]' : 'bg-[#d9d9d9] md:dark:bg-[#1e293b]'
      }`}
    >
      <span
        className={`block h-[22px] w-[27px] rounded-full bg-white transition-transform md:h-[27px] md:w-[35px] ${
          checked ? 'translate-x-[21px] md:translate-x-[27px]' : 'translate-x-0'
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
  subtitle?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className={ROW}>
      <div>
        <p className={`${ROW_TITLE} text-black dark:text-white`}>{title}</p>
        {subtitle && <p className={ROW_TEXT}>{subtitle}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

/** Row that opens something. `--nav-top` and `--nav-bottom` set the space around it on the web. */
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
  subtitle?: string;
  onClick: () => void;
  danger?: boolean;
  expanded?: boolean;
  /** Phone only. */
  icon?: LucideIcon;
  /** Short current value beside the arrow, phone only. */
  value?: string | number;
}) {
  return (
    <div className="border-[#d9d9d9] md:border-b md:pt-[var(--nav-top,8px)] md:pb-[var(--nav-bottom,8px)] dark:border-white/15">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onClick}
        className="flex min-h-16 w-full items-center gap-3 py-2.5 text-left transition hover:opacity-80 md:min-h-[68px] md:gap-4 md:py-3 md:dark:bg-[#111827] cursor-pointer"
      >
        <RowIcon icon={icon} />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-[14px] leading-6 ${danger ? 'text-[#e11d48] dark:text-[#fb7185]' : 'text-black dark:text-white'}`}
          >
            {title}
          </span>
          {subtitle && (
            <span className="mt-0.5 block text-[12px] leading-4 font-medium text-[#595959] md:mt-1 dark:text-slate-400">
              {subtitle}
            </span>
          )}
        </span>
        {value !== undefined && value !== '' && (
          <span className="-mr-2 shrink-0 text-[12px] font-medium text-[#595959] md:hidden dark:text-slate-400">
            {value}
          </span>
        )}
        <RowChevron expanded={expanded} />
      </button>
    </div>
  );
}

/** Centred note at the bottom of a phone settings page. */
export function PhoneFooter({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 border-t border-dashed border-[#d9d9d9] pt-3.5 text-center text-[12px] leading-6 text-[#595959] dark:border-white/15 dark:text-slate-400">
      {children}
    </p>
  );
}

/** One phone settings page: heading, groups 20px apart and the note at the bottom. */
export function PhonePage({
  title,
  text,
  note,
  top,
  children,
}: {
  title: string;
  text: string;
  note: ReactNode;
  /** Shown above the heading. */
  top?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5">
      {top}
      <PhoneHead title={title} text={text} />
      {children}
      <PhoneFooter>{note}</PhoneFooter>
    </div>
  );
}

/** Titled group of rows on a phone settings page, with a dotted line above unless it is the first. */
export function PhoneGroup({ title, first = false, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <section
      className={`flex flex-col gap-1 ${first ? '' : 'border-t border-dashed border-[#d9d9d9] pt-5 dark:border-white/15'}`}
    >
      <h2 className="font-bold text-black dark:text-white">{title}</h2>
      {children}
    </section>
  );
}

/** Text opened under a phone row. */
export function PhoneNote({ children }: { children: ReactNode }) {
  return <div className="pb-3 text-[14px] leading-6 text-[#595959] dark:text-slate-300">{children}</div>;
}

/** Row of choices, one of them selected. */
export function ChoiceChips({
  options,
  value,
  onPick,
}: {
  options: Record<string, string>;
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <div className="my-2 flex flex-wrap gap-2 rounded-[14px] bg-[#f7f7fa] p-4 dark:bg-[#111827]">
      {Object.entries(options).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onPick(key)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
            value === key
              ? 'bg-[#5f03ff] text-white'
              : 'border border-black/10 bg-white text-black dark:border-white/15 dark:bg-[#141226] dark:text-white'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
