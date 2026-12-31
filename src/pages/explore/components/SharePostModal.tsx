/**
 * @module pages/explore/components/SharePostModal.tsx
 * Explore, global pulse map, and events view component (SharePostModal).
 */
import { useEffect, useState } from 'react';
import { X, ArrowLeft, ArrowRight, Check, Search, Send } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS } from '@/constants/media';
import { useAppSelector } from '@/store/hooks';
import { useIsPhone } from '@/hooks/useIsPhone';
import type { ShareFriend, VerifiedPin } from '@/types';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { captionWithoutTags } from '@/utils/apiShapes';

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
  const tags = pin?.hashtags?.length ? pin.hashtags : (pin?.caption?.match(/#\w+/g) ?? []);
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
    <div data-full-page className="animate-[infliq-fade-in_0.18s_ease-out] fixed inset-0 z-50 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden bg-[#f7f7f7] dark:bg-[#0b0f1a]">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close share view"
        className="absolute top-6 left-[22px] z-20 inline-flex h-[43px] w-[43px] items-center justify-center rounded-full bg-white text-black shadow-md transition hover:scale-105 dark:bg-[#1e293b] dark:text-white cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Left Framed Photo Stage */}
      <div className="relative flex min-w-0 flex-1 items-center justify-center p-8 md:px-5 md:py-[72px] lg:px-[104px]">
        <button
          type="button"
          onClick={() => (onPrevPin ? onPrevPin() : onClose())}
          aria-label="Previous post"
          className="hidden sm:inline-flex absolute left-[22px] h-[55px] w-[56px] items-center justify-center rounded-[10px] border border-[#e5e5e5] bg-white text-black shadow-[0_4px_4px_rgba(0,0,0,0.08)] dark:border-white/10 transition hover:scale-105 dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        {pin.image ? (
        <img
          src={pin.image}
          alt={pin.author}
          className="max-h-[48vh] w-full rounded-[24px] border-8 border-white object-cover shadow-[0_3px_6px_rgba(0,0,0,0.25)] md:max-h-[calc(100dvh-144px)] md:w-auto lg:min-h-[45%] md:max-w-full dark:border-[#1e293b]"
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
          className="hidden sm:inline-flex absolute right-[27px] h-[55px] w-[56px] items-center justify-center rounded-[10px] border border-[#e5e5e5] bg-white text-black shadow-[0_4px_4px_rgba(0,0,0,0.08)] dark:border-white/10 transition hover:scale-105 dark:bg-[#1e293b] dark:text-white cursor-pointer"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {/* Right Share to Friends Drawer */}
      <aside className="flex w-full md:w-[clamp(340px,31.54vw,545px)] shrink-0 flex-col border-l border-black/10 bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="px-5 pt-[21px] pb-[21px]">
          <div className="flex items-center gap-2.5">
            <img
              src={pin.avatar}
              alt={pin.author}
              className="h-[47px] w-[47px] rounded-full object-cover"
            />
            <span className="text-[18px] font-bold text-black dark:text-white">
              {pin.author}
            </span>
            <VerifiedBadge size={18} />
          </div>

          <p className="mt-1.5 text-[16px] leading-[21px] wrap-anywhere whitespace-pre-line text-black dark:text-slate-300">
            {captionWithoutTags(pin.caption || pin.location || '', tags)}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-x-[23px] gap-y-1 leading-[21px]">
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-[16px] font-medium text-[#5f03ff] dark:text-[#a78bfa]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between px-5 pb-[17px]">
          <h3 className="text-[20px] leading-6 font-bold text-black dark:text-white">
            Share to friends
          </h3>
          <button
            type="button"
            onClick={() => setFriendSearchOpen((s) => !s)}
            aria-label="Search friends"
            className="inline-flex h-[43px] w-[43px] items-center justify-center rounded-full border border-[#e5e5ea] bg-white text-black hover:bg-black/5 dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        {friendSearchOpen && (
          <div className="px-5 pb-3">
            <input
              type="text"
              value={friendQuery}
              onChange={(e) => setFriendQuery(e.target.value)}
              placeholder="Filter friends..."
              className="w-full rounded-[10px] border border-[#d0d5dd] px-3 py-1.5 text-[13px] outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#111827] dark:text-white"
            />
          </div>
        )}

        <div className="flex-1 space-y-[11px] overflow-y-auto pr-[21px] pl-5 pb-4 [scrollbar-width:none]">
          {visibleFriends.map((f) => {
            const checked = selectedFriends.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onToggleFriend(f.id)}
                className={`flex w-full items-center justify-between rounded-[8px] border px-2.5 min-h-[74px] text-left transition hover:border-[#5f03ff] cursor-pointer ${
                  checked
                    ? 'border-[#5f03ff]/40 bg-[#faf7ff] dark:border-[#5f03ff]/50 dark:bg-[#5f03ff]/10'
                    : 'border-[#e5e5ea] bg-[#fafafa] dark:border-white/10 dark:bg-[#0f172a]'
                }`}
              >
                <div className="flex items-center gap-[18px]">
                  <img
                    src={f.avatar}
                    alt={f.name}
                    className="h-[47px] w-[47px] rounded-full object-cover"
                  />
                  <div>
                    <p className="text-[15px] leading-[17px] font-semibold text-black dark:text-white">
                      {f.name}
                    </p>
                    <p className="text-[13px] leading-4 text-[#8e8e93]">{f.location}</p>
                  </div>
                </div>
                {checked && (
                  <span className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#5f03ff] text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-[17px] border-t border-black/10 pt-[21px] pr-[25px] pb-[22px] pl-5 dark:border-white/10">
          <img
            src={authUser?.avatar || defaultAvatar}
            alt=""
            className="h-[51px] w-[51px] rounded-full object-cover"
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
            className="disabled:opacity-50 disabled:cursor-not-allowed inline-flex h-[42px] items-center gap-1.5 rounded-[10px] bg-[#5f03ff] pr-[18px] pl-3.5 text-[16px] font-medium text-white transition hover:bg-[#4900cc] cursor-pointer"
          >
            <FigmaIcon src={FIGMA_ICONS.sendFilled} mode="mask" className="h-4 w-4 text-white" />
            <span>{shareSent ? 'Sent!' : isSharing ? 'Sending…' : 'Send'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
