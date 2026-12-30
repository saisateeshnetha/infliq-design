/**
 * @module components/common/ui.tsx
 * Small building blocks shared by the account, community, and creation screens.
 */
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import type { ApiPerson } from '@/utils/apiShapes';

export const INPUT_CLASS =
  'mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm text-black outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white';
export const PRIMARY_BTN =
  'inline-flex h-10 items-center justify-center rounded-xl bg-[#5f03ff] px-5 text-xs font-semibold text-white transition hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer';
export const SMALL_BTN =
  'shrink-0 rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-semibold text-black transition hover:border-[#5f03ff] hover:text-[#5f03ff] disabled:opacity-60 dark:border-white/20 dark:text-white cursor-pointer';
export const PANEL_CLASS =
  'my-2 space-y-2 rounded-[14px] bg-[#f7f7fa] p-4 text-xs text-[#444] dark:bg-[#111827] dark:text-slate-300';

export function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEscapeKey(onClose);
  return (
    <div
      onClick={onClose}
      className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="animate-[infliq-pop-in_0.2s_ease-out] flex max-h-[88vh] w-full max-w-[480px] flex-col rounded-[24px] bg-white p-5 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
      >
        <div className="mb-4 flex items-center justify-between border-b border-black/10 pb-3 dark:border-white/10">
          <h3 className="text-base font-bold text-black dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1 text-slate-500 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
      </div>
    </div>
  );
}

/** Loading, error, and empty copy for a list; renders nothing once there are rows. */
export function ListStatus({
  loading,
  error,
  empty,
  emptyText,
}: {
  loading: boolean;
  error: boolean;
  empty: boolean;
  emptyText: string;
}) {
  const text = loading ? 'Loading…' : error ? 'Could not load this right now.' : empty ? emptyText : '';
  if (!text) return null;
  return <p className="py-3 text-center text-xs text-slate-500 dark:text-slate-400">{text}</p>;
}

export function PersonRow({
  person,
  onOpen,
  children,
}: {
  person: ApiPerson;
  onOpen?: (id: string, name: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <button
        type="button"
        onClick={() => person.id && onOpen?.(person.id, person.username || person.name)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer hover:opacity-80"
      >
        <img src={person.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-black dark:text-white">
            {person.name}
          </span>
          {person.username && (
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              @{person.username}
            </span>
          )}
        </span>
      </button>
      {children && <div className="flex shrink-0 items-center gap-1.5">{children}</div>}
    </div>
  );
}
