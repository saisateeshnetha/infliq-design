/**
 * @module pages/auth/components/AccountPicker.tsx
 * Lets the user choose one of the accounts that share an email or mobile number.
 */
import { UserCheck, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import type { AuthUser } from '@/types';

interface AccountPickerProps {
  hint: string;
  accounts: AuthUser[];
  busy: boolean;
  onPick: (accountId: string) => void;
  onClose: () => void;
}

export function AccountPicker({ hint, accounts, busy, onPick, onClose }: AccountPickerProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[400px] max-h-[calc(100dvh-32px)] overflow-y-auto space-y-4 rounded-[24px] bg-white p-6 text-black shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827] dark:text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff]">
              <UserCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold">Choose Account</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {hint}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel account selection"
            className="rounded-full p-1 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {accounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              disabled={busy}
              onClick={() => onPick(acc.id)}
              className="flex w-full items-center gap-3 rounded-xl border border-black/10 p-2.5 text-left transition hover:border-[#5f03ff] hover:bg-[#f2eefd]/40 disabled:opacity-60 dark:border-white/10 dark:hover:bg-white/5 cursor-pointer"
            >
              <img
                src={acc.avatar || defaultAvatar}
                alt={acc.name || acc.username}
                className="h-10 w-10 rounded-full object-cover bg-[#f2eefd]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{acc.name || acc.username}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  @{acc.username}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
