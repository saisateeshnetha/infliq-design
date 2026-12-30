/**
 * @module pages/explore/components/SharePostModal.tsx
 * Explore, global pulse map, and events view component (SharePostModal).
 */
import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Check, Search, Send } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { useAppSelector } from '@/store/hooks';
import { useIsPhone } from '@/hooks/useIsPhone';
import type { ShareFriend, VerifiedPin } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';

interface SharePostModalProps {
  pin: VerifiedPin | null;
  friends: ShareFriend[];
  selectedFriends: string[];
  onToggleFriend: (id: string) => void;
  shareNote: string;
  onChangeNote: (val: string) => void;
  shareSent: boolean;
  isSharing: boolean;
  onSend: () => void;
  onPrevPin?: () => void;
  onNextPin?: () => void;
  onClose: () => void;
}

export function SharePostModal({
  pin,
  friends,
  selectedFriends,
  onToggleFriend,
  shareNote,
  onChangeNote,
  shareSent,
  isSharing,
  onSend,
  onPrevPin,
  onNextPin,
  onClose,
}: SharePostModalProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [friendSearchOpen, setFriendSearchOpen] = useState(false);
  const [friendQuery, setFriendQuery] = useState('');
  const isPhone = useIsPhone();
  const [friendsOpen, setFriendsOpen] = useState(false);

  useEffect(() => {
    if (!pin) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrevPin?.();
      if (e.key === 'ArrowRight') onNextPin?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pin, onClose, onPrevPin, onNextPin]);

  if (!pin) return null;

  const visibleFriends = friendQuery.trim()
    ? friends.filter((f) => f.name.toLowerCase().includes(friendQuery.trim().toLowerCase()))
    : friends;

  if (isPhone) {
    const round =
      'inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-md cursor-pointer';
    return (
      <div data-full-page className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 bg-black text-white">
        {pin.image ? (
          <img src={pin.image} alt={pin.author} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center bg-linear-to-br from-[#5f03ff] to-[#16132b] p-10 text-center text-[20px] font-semibold">
            {pin.caption}
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-b from-black/45 via-transparent to-black/70" />
        {onPrevPin && (
          <button type="button" onClick={onPrevPin} aria-label="Previous post" className="absolute inset-y-24 left-0 w-1/3" />
        )}
        {onNextPin && (
          <button type="button" onClick={onNextPin} aria-label="Next post" className="absolute inset-y-24 right-0 w-1/3" />
        )}
        <div className="absolute top-6 left-8 flex items-center gap-2.5">
          <img src={pin.avatar} alt="" className="h-[52px] w-[52px] rounded-full object-cover" />
          <span className="text-[14px] font-bold">{pin.author}</span>
          <VerifiedBadge size={16} />
        </div>
        <div className="absolute inset-x-8 bottom-[max(34px,env(safe-area-inset-bottom))]">
          <p className="mb-5 line-clamp-2 border-b border-white/40 pb-4 text-[14px]">{pin.caption || pin.location}</p>
          <div className="flex justify-center gap-[18px]">
            <button type="button" onClick={() => setFriendsOpen(true)} aria-label="Share to friends" className={round}>
              <Send className="h-5 w-5" />
            </button>
            <button type="button" onClick={onClose} aria-label="Close share view" className={round}>
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {friendsOpen && (
          <div className="absolute inset-0 flex flex-col justify-end">
            <button type="button" aria-label="Close friends" onClick={() => setFriendsOpen(false)} className="flex-1" />
            <div className="animate-[infliq-pop-in_0.2s_ease-out] flex max-h-[62dvh] flex-col rounded-t-[40px] bg-black/55 px-[15px] pt-3 pb-[max(20px,env(safe-area-inset-bottom))] backdrop-blur-xl">
              <span className="mx-auto mb-4 h-1 w-16 shrink-0 rounded-full bg-white/50" />
              <div className="grid min-h-0 grid-cols-4 gap-y-5 overflow-y-auto">
                {visibleFriends.map((f) => {
                  const checked = selectedFriends.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => onToggleFriend(f.id)}
                      className="flex min-w-0 flex-col items-center gap-1 text-[12px] font-medium cursor-pointer"
                    >
                      <span className="relative">
                        <img
                          src={f.avatar}
                          alt=""
                          className={`h-[58px] w-[58px] rounded-full object-cover ${checked ? 'ring-3 ring-[#8b4dff]' : ''}`}
                        />
                        {checked && (
                          <span className="absolute -right-0.5 -bottom-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#5f03ff]">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                        )}
                      </span>
                      <span className="w-full truncate px-1 text-center">{f.name}</span>
                    </button>
                  );
                })}
              </div>
              {visibleFriends.length === 0 && <p className="py-4 text-center text-[13px] text-white/70">No friends found</p>}
              <label className="mt-5 flex h-[55px] shrink-0 items-center gap-2.5 rounded-[15px] bg-white px-4 text-[#667085]">
                <Search className="h-5 w-5 shrink-0" />
                <input
                  type="text"
                  value={friendQuery}
                  onChange={(e) => setFriendQuery(e.target.value)}
                  placeholder="Search"
                  aria-label="Search friends"
                  className="w-full min-w-0 bg-transparent text-[16px] text-black outline-none placeholder:text-[#667085]"
                />
              </label>
              {selectedFriends.length > 0 && (
                <div className="mt-3 flex shrink-0 items-center gap-3">
                  <input
                    type="text"
                    value={shareNote}
                    onChange={(e) => onChangeNote(e.target.value)}
                    placeholder="Type Comment"
                    aria-label="Comment"
                    className="h-12 min-w-0 flex-1 rounded-[12px] bg-white/15 px-4 text-[16px] outline-none placeholder:text-white/70"
                  />
                  <button
                    type="button"
                    onClick={onSend}
                    disabled={isSharing || shareSent}
                    className="h-12 shrink-0 rounded-[12px] bg-[#5f03ff] px-5 text-[15px] font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {shareSent ? 'Sent!' : isSharing ? 'Sending…' : 'Send'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-full-page className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden bg-[#f8f8fa] dark:bg-[#0b0f1a]">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close share view"
        className="absolute top-6 left-6 z-20 inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#e5e5ea] bg-white text-black shadow-sm transition hover:scale-105 dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Left Framed Photo Stage */}
      <div className="relative flex flex-1 items-center justify-center p-8 md:p-16">
        <button
          type="button"
          onClick={() => (onPrevPin ? onPrevPin() : onClose())}
          aria-label="Previous post"
          className="hidden sm:inline-flex absolute left-6 h-[44px] w-[44px] items-center justify-center rounded-[10px] border border-[#e5e5ea] bg-white text-black shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition hover:scale-105 dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {pin.image ? (
        <img
          src={pin.image}
          alt={pin.author}
          className="max-h-[48vh] md:max-h-[78vh] w-full max-w-[740px] rounded-[24px] border-4 border-white object-cover shadow-[0_8px_36px_rgba(0,0,0,0.08)] dark:border-[#111827]"
        />
        ) : (
          <div className="flex h-[60vh] w-full max-w-[740px] items-center justify-center rounded-[24px] border-4 border-white bg-linear-to-br from-[#5f03ff] to-[#16132b] p-10 text-center text-[24px] font-semibold text-white shadow-[0_8px_36px_rgba(0,0,0,0.08)] dark:border-[#111827]">
            {pin.caption}
          </div>
        )}

        <button
          type="button"
          onClick={() => (onNextPin ? onNextPin() : onClose())}
          aria-label="Next post"
          className="hidden sm:inline-flex absolute right-6 h-[44px] w-[44px] items-center justify-center rounded-[10px] border border-[#e5e5ea] bg-white text-black shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition hover:scale-105 dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Right Share to Friends Drawer */}
      <aside className="flex w-full md:w-[460px] lg:w-[500px] shrink-0 flex-col bg-white shadow-[-4px_0_24px_rgba(0,0,0,0.04)] dark:border-l dark:border-white/10 dark:bg-[#111827]">
        <div className="px-7 pt-7 pb-4">
          <div className="flex items-center gap-3">
            <img
              src={pin.avatar}
              alt={pin.author}
              className="h-10 w-10 rounded-full object-cover"
            />
            <span className="text-[16px] font-semibold text-black dark:text-white">
              {pin.author}
            </span>
            <VerifiedBadge size={18} />
          </div>

          <p className="mt-3.5 text-[13.5px] leading-relaxed text-[#222222] dark:text-slate-300">
            {pin.caption || pin.location}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-3">
            {(pin.hashtags ?? []).map((tag) => (
              <span
                key={tag}
                className="text-[13px] font-medium text-[#5f03ff] dark:text-[#a78bfa]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between px-7 pt-1 pb-3">
          <h3 className="text-[15.5px] font-bold text-black dark:text-white">
            Share to friends
          </h3>
          <button
            type="button"
            onClick={() => setFriendSearchOpen((s) => !s)}
            aria-label="Search friends"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e5e5ea] bg-white text-black hover:bg-black/5 dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        {friendSearchOpen && (
          <div className="px-7 pb-3">
            <input
              type="text"
              value={friendQuery}
              onChange={(e) => setFriendQuery(e.target.value)}
              placeholder="Filter friends..."
              className="w-full rounded-[10px] border border-[#d0d5dd] px-3 py-1.5 text-[13px] outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#111827] dark:text-white"
            />
          </div>
        )}

        <div className="flex-1 space-y-2.5 overflow-y-auto px-7 pb-4">
          {visibleFriends.map((f) => {
            const checked = selectedFriends.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onToggleFriend(f.id)}
                className={`flex w-full items-center justify-between rounded-[14px] border px-4 py-2.5 text-left transition hover:border-[#5f03ff] cursor-pointer ${
                  checked
                    ? 'border-[#5f03ff]/40 bg-[#faf7ff] dark:border-[#5f03ff]/50 dark:bg-[#5f03ff]/10'
                    : 'border-[#e5e5ea] bg-white dark:border-white/10 dark:bg-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={f.avatar}
                    alt={f.name}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-[13px] font-semibold text-black dark:text-white">
                      {f.name}
                    </p>
                    <p className="text-[11px] text-[#8e8e93]">{f.location}</p>
                  </div>
                </div>
                {checked && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#5f03ff] text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 border-t border-black/10 px-6 py-4 dark:border-white/10">
          <img
            src={authUser?.avatar || defaultAvatar}
            alt=""
            className="h-10 w-10 rounded-full object-cover"
          />
          <input
            type="text"
            value={shareNote}
            onChange={(e) => onChangeNote(e.target.value)}
            placeholder="Type Comment"
            className="flex-1 bg-transparent text-[14px] text-black outline-none placeholder:text-[#737373] dark:text-white"
          />
          <button
            type="button"
            onClick={onSend}
            disabled={isSharing || shareSent || selectedFriends.length === 0}
            title={selectedFriends.length === 0 ? 'Pick at least one friend' : undefined}
            className="disabled:opacity-50 disabled:cursor-not-allowed inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-[#5f03ff] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#4900cc] cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.sendFilled} mode="mask" className="h-4 w-4 text-white" />
            <span>{shareSent ? 'Sent!' : isSharing ? 'Sending…' : 'Send'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
