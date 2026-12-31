/**
 * @module pages/messaging/MessagesInboxView.tsx
 * Real-time messaging, notifications, and video call view component (MessagesInboxView).
 */
import { useEffect, useRef, useState } from 'react';
import EmojiPicker, { type EmojiClickData } from 'emoji-picker-react';
import { Virtuoso } from 'react-virtuoso';
import toast from 'react-hot-toast';
import { ArrowLeft, ChevronLeft, Search, Phone, Video, Paperclip, Send, Smile, Mic, Square, SquarePen, X } from 'lucide-react';
import defaultAvatar from '@/assets/default-avatar.svg';
import type { useMessagingController } from '@/hooks/controllers/useMessagingController';
import { notifyComingSoon } from '@/utils/comingSoon';
import { createMediaStreamRecorder } from '@/services/mediaService';
import {
  getRealtimeSocket,
  isRealtimeEnabled,
  subscribeToRealtimeEvents,
} from '@/services/realtimeChatService';
import { uploadFileToS3 } from '@/services/s3UploadService';
import { useAppSelector } from '@/store/hooks';
import { ComingSoonBadge, EmptyState } from '@/components/common';
import { PHONE_BAR_BUTTON, PhoneTopBar } from '@/components/common/PhoneTopBar';
import { VideoCallView } from '@/pages/messaging/components/VideoCallView';

interface SuggestedContact {
  id: string;
  name: string;
  avatar?: string;
  handle?: string;
}

interface MessagesInboxViewProps {
  messaging: ReturnType<typeof useMessagingController>;
  suggestedContacts?: SuggestedContact[];
  onOpenProfile?: (userId: string, username?: string) => void;
  onBack: () => void;
}

export function MessagesInboxView({
  messaging,
  suggestedContacts = [],
  onOpenProfile,
  onBack,
}: MessagesInboxViewProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatQuery, setNewChatQuery] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [callMode, setCallMode] = useState<'audio' | 'video'>('video');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<{ stop: () => void } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const authUser = useAppSelector((s) => s.auth.user);

  useEffect(() => {
    getRealtimeSocket(accessToken);
    const unsub = subscribeToRealtimeEvents({
      onTyping: (payload) => {
        if (payload.chatId === messaging.activeChat?.id) {
          setTypingUser(payload.userId || messaging.activeChat.name);
          if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
          typingTimerRef.current = window.setTimeout(() => setTypingUser(null), 2500);
        }
      },
    });
    return () => {
      unsub();
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, [accessToken, messaging.activeChat?.id, messaging.activeChat?.name]);

  const handleToggleVoiceNote = async () => {
    if (recordingVoice) {
      recorderRef.current?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setRecordingVoice(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error('Microphone is unavailable in this browser');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setRecordingVoice(true);
      recorderRef.current = createMediaStreamRecorder(stream, async (blob) => {
        stream.getTracks().forEach((t) => t.stop());
        setRecordingVoice(false);
        setUploadingMedia(true);
        try {
          const audioFile = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
          const { publicUrl } = await uploadFileToS3(audioFile);
          messaging.setMessageDraft((d) => `${d ? `${d} ` : ''}${publicUrl}`);
          toast.success('Voice note ready to send');
        } catch {
          const localUrl = URL.createObjectURL(blob);
          messaging.setMessageDraft((d) => `${d ? `${d} ` : ''}${localUrl}`);
          toast.success('Voice note recorded');
        } finally {
          setUploadingMedia(false);
        }
      });
    } catch {
      setRecordingVoice(false);
      toast.error('Microphone permission denied');
    }
  };
  if (messaging.inVideoCall && messaging.activeChat) {
    return (
      <VideoCallView
        chat={messaging.activeChat}
        initialMode={callMode}
        muted={messaging.callMuted}
        onToggleMute={messaging.toggleCallMuted}
        onEndCall={() => messaging.setInVideoCall(false)}
      />
    );
  }

  return (
    <div
      className={`mx-auto grid ${
        messaging.activeChat && messaging.mobileThreadOpen ? 'h-dvh' : 'h-[calc(100dvh-64px-env(safe-area-inset-bottom))]'
      } md:h-[calc(100dvh-82px)] max-w-[1280px] grid-cols-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr] overflow-hidden bg-white dark:bg-[#0b0f1a]`}
    >
      {/* Left Conversation List */}
      <aside
        className={`flex min-h-0 h-full min-w-0 flex-col overflow-hidden border-r border-black/10 p-4 dark:border-white/10 ${
          messaging.mobileThreadOpen ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="-mx-4 -mt-4 mb-4 md:hidden">
          <PhoneTopBar
            title="Messages"
            onBack={onBack}
            note={!isRealtimeEnabled() && <ComingSoonBadge />}
            action={
              <button
                type="button"
                onClick={() => {
                  setNewChatQuery('');
                  setNewChatOpen(true);
                }}
                aria-label="New chat"
                className={PHONE_BAR_BUTTON}
              >
                <SquarePen className="h-5 w-5" />
              </button>
            }
          />
        </div>
        <div className="mb-4 hidden items-center justify-between md:flex">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-[#111827] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h1 className="text-lg font-bold text-black dark:text-white">Messages</h1>
            {!isRealtimeEnabled() && <ComingSoonBadge />}
          </div>
          <button
            type="button"
            onClick={() => {
              setNewChatQuery('');
              setNewChatOpen(true);
            }}
            aria-label="New chat"
            title="New chat"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-[#2a2845] cursor-pointer"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <label className="mb-4 flex h-11 shrink-0 items-center gap-2 rounded-2xl border border-black/10 bg-[#f7f7fa] px-3.5 max-md:mx-2 max-md:mt-2 max-md:h-14 max-md:bg-white dark:border-white/10 dark:bg-[#111827]">
          <Search className="h-4 w-4 text-slate-400 max-md:h-5 max-md:w-5" />
          <input
            type="text"
            value={messaging.chatSearch}
            onChange={(e) => messaging.setChatSearch(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-xs outline-none max-md:text-[16px]"
          />
        </label>

        {/* Online Friends Row */}
        <div className="no-scrollbar mb-4 flex gap-3 overflow-x-auto pb-1">
          {messaging.chats.slice(0, 5).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                messaging.setActiveChatId(c.id);
                messaging.setMobileThreadOpen(true);
              }}
              className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
            >
              <div className="relative">
                <img src={c.avatar || defaultAvatar} alt={c.name} className="h-12 w-12 rounded-full object-cover max-md:h-14 max-md:w-14" />
                <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-[#0b0f1a]" />
              </div>
              <span className="text-[11px] font-medium text-black dark:text-slate-200">
                {c.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>

        {/* Chat Rows */}
        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {messaging.chats.length === 0 && (
            <div className="py-4">
              <p className="mb-3 text-center text-xs text-slate-400">
                {suggestedContacts.length > 0
                  ? 'Start a conversation with someone you follow:'
                  : 'No conversations yet.'}
              </p>
              <div className="space-y-1.5">
                {suggestedContacts.slice(0, 8).map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() =>
                      messaging.openChatWithUser({
                        id: contact.id,
                        name: contact.name,
                        avatar: contact.avatar,
                      })
                    }
                    className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <img
                      src={contact.avatar || defaultAvatar}
                      alt={contact.name}
                      className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd] max-md:h-14 max-md:w-14"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold max-md:text-[15px] text-black dark:text-white">
                        {contact.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {contact.handle || 'Tap to message'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {messaging.chats.map((c) => {
            const active = c.id === messaging.activeChatId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  messaging.setActiveChatId(c.id);
                  messaging.setMobileThreadOpen(true);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#f2eefd] dark:bg-[#5f03ff]/20'
                    : 'hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img src={c.avatar || defaultAvatar} alt={c.name} className="h-11 w-11 shrink-0 rounded-full object-cover bg-[#f2eefd] max-md:h-14 max-md:w-14" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-black dark:text-white">
                      {c.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {c.preview}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[10px] text-slate-400">{c.time}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Active Thread */}
      <section
        className={`flex min-h-0 h-full min-w-0 flex-col justify-between overflow-hidden bg-[#f7f7fa] dark:bg-[#0f172a] ${
          messaging.mobileThreadOpen ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!messaging.activeChat ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
            <EmptyState
              title={isRealtimeEnabled() ? 'No messages yet' : 'Messages are coming soon'}
              description={
                isRealtimeEnabled()
                  ? 'Direct messages and group chats will appear here once you start a conversation.'
                  : 'Chat, audio and video calls arrive in Phase 2.'
              }
            />
            {suggestedContacts.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 max-w-[440px]">
                {suggestedContacts.slice(0, 5).map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() =>
                      messaging.openChatWithUser({
                        id: contact.id,
                        name: contact.name,
                        avatar: contact.avatar,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-black shadow-xs transition hover:border-[#5f03ff] hover:text-[#5f03ff] dark:border-white/15 dark:bg-[#111827] dark:text-white cursor-pointer"
                  >
                    <img
                      src={contact.avatar || defaultAvatar}
                      alt={contact.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    <span>Message {contact.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="flex items-center justify-between border-b border-black/10 bg-white px-4 sm:px-5 py-3.5 max-md:shrink-0 max-md:gap-2 max-md:bg-linear-to-b max-md:from-[#e9e9e9] max-md:to-[#f7f7f7] max-md:px-[clamp(12px,5.3vw,23px)] max-md:py-4 dark:border-white/10 dark:bg-[#0b0f1a] max-md:dark:from-[#111827] max-md:dark:to-[#0b0f1a]">
              <div className="flex min-w-0 items-center gap-3 max-md:flex-1">
                <button
                  type="button"
                  onClick={() => messaging.setMobileThreadOpen(false)}
                  aria-label="Back to conversations"
                  className="inline-flex lg:hidden h-9 w-9 max-md:h-[47px] max-md:w-[47px] shrink-0 items-center justify-center rounded-full bg-slate-100 max-md:bg-[#d5d5d5] dark:bg-[#111827] max-md:dark:bg-[#1e293b] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 max-md:hidden" />
                  <ChevronLeft className="h-5 w-5 md:hidden" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    messaging.activeChat &&
                    onOpenProfile?.(messaging.activeChat.id, messaging.activeChat.name)
                  }
                  className="flex min-w-0 items-center gap-3 text-left cursor-pointer transition hover:opacity-85 max-md:mx-auto max-md:gap-1.5"
                >
                  <img
                    src={messaging.activeChat.avatar || defaultAvatar}
                    alt={messaging.activeChat.name}
                    className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd] min-[400px]:max-md:h-[52px] min-[400px]:max-md:w-[52px]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-black dark:text-white">
                      {messaging.activeChat.name}
                    </p>
                    <p className="text-[11px] text-emerald-500 max-md:hidden">Active now</p>
                  </div>
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2 min-[400px]:max-md:gap-3">
                {!isRealtimeEnabled() && (
                  <ComingSoonBadge className="max-sm:hidden" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCallMode('audio');
                    messaging.setInVideoCall(true);
                    notifyComingSoon('Live audio calling');
                  }}
                  aria-label="Audio call, coming soon"
                  title="Coming soon"
                  className="inline-flex h-10 w-10 min-[360px]:max-md:h-[47px] min-[360px]:max-md:w-[47px] items-center justify-center rounded-full bg-slate-100 max-md:bg-[#d5d5d5] text-slate-700 max-md:text-black max-md:dark:text-slate-100 hover:bg-slate-200 dark:bg-[#1e293b] dark:text-slate-200 dark:hover:bg-[#334155] cursor-pointer"
                >
                  <Phone className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCallMode('video');
                    messaging.setInVideoCall(true);
                    notifyComingSoon('Live video calling');
                  }}
                  aria-label="Video call, coming soon"
                  title="Coming soon"
                  className="inline-flex h-10 w-10 min-[360px]:max-md:h-[47px] min-[360px]:max-md:w-[47px] items-center justify-center rounded-full bg-slate-100 max-md:bg-[#d5d5d5] text-slate-700 max-md:text-black max-md:dark:text-slate-100 hover:bg-slate-200 dark:bg-[#1e293b] dark:text-slate-200 dark:hover:bg-[#334155] cursor-pointer"
                >
                  <Video className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Virtualized Message Bubbles (react-virtuoso) */}
            <div className="min-h-0 flex-1 p-5 max-md:px-[clamp(12px,5.3vw,23px)] max-md:pt-2.5 max-md:pb-2 overflow-hidden flex flex-col">
              <div className="mb-3 flex justify-center">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-xs max-md:bg-[#ececec] max-md:px-[22px] max-md:py-[5px] max-md:text-[14px] max-md:text-black max-md:shadow-none dark:bg-[#1e293b] dark:text-slate-300 max-md:dark:text-slate-100">
                  Today
                </span>
              </div>

              {messaging.activeChat.messages.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <img
                    src={messaging.activeChat.avatar || defaultAvatar}
                    alt={messaging.activeChat.name}
                    className="mb-3 h-14 w-14 rounded-full object-cover bg-[#f2eefd] shadow-xs"
                  />
                  <p className="text-sm font-semibold text-black dark:text-white">
                    {messaging.activeChat.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Say hi to start your conversation!
                  </p>
                </div>
              ) : (
                <Virtuoso
                  className="flex-1"
                  data={messaging.activeChat.messages}
                  followOutput="smooth"
                  itemContent={(_, m) => {
                    const isMe = m.from === 'me';
                    return (
                      <div
                        key={m.id}
                        className={`mb-3 flex items-end gap-2.5 max-md:items-start max-md:gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isMe && (
                          <img
                            src={messaging.activeChat?.avatar || defaultAvatar}
                            alt=""
                            className="h-7 w-7 max-md:h-11 max-md:w-11 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                          />
                        )}
                        <div
                          className={`max-w-[75%] wrap-anywhere rounded-2xl px-4 py-2.5 text-sm shadow-xs max-md:max-w-[68%] max-md:rounded-[15px] max-md:bg-[#e6e6e6] max-md:text-black max-md:shadow-none max-md:dark:bg-[#1e293b] max-md:dark:text-slate-100 ${
                            isMe
                              ? 'bg-[#5f03ff] text-white max-md:rounded-tr-none'
                              : 'bg-white max-md:rounded-tl-none text-black dark:bg-[#1e293b] dark:text-slate-100'
                          }`}
                        >
                          {/^https?:\/\/.*\.(webm|ogg|mp3|wav)(\?.*)?$/i.test(m.text.trim()) ||
                          m.text.trim().startsWith('blob:') ? (
                            <audio controls src={m.text.trim()} className="h-9 max-w-[220px]" />
                          ) : (
                            <p>{m.text}</p>
                          )}
                          <span
                            className={`mt-1 block text-[10px] ${
                              isMe ? 'text-white/70 max-md:text-slate-500 max-md:dark:text-slate-400' : 'text-slate-400 max-md:text-slate-500 max-md:dark:text-slate-400'
                            }`}
                          >
                            {m.time}
                          </span>
                        </div>
                        {isMe && (
                          <img
                            src={authUser?.avatar || defaultAvatar}
                            alt=""
                            className="h-11 w-11 shrink-0 rounded-full object-cover bg-[#f2eefd] md:hidden"
                          />
                        )}
                      </div>
                    );
                  }}
                />
              )}
            </div>

            {typingUser && (
              <div className="shrink-0 bg-[#f7f7fb] px-5 py-1.5 text-xs font-medium text-[#5f03ff] dark:bg-[#121526] dark:text-[#b794ff]">
                {typingUser} is typing...
              </div>
            )}

            {!isRealtimeEnabled() && (
              <p className="shrink-0 bg-[#f7f7fa] px-5 py-1.5 text-center text-xs text-slate-500 dark:bg-[#0f172a] dark:text-slate-400">
                Chat is coming soon. Messages are not delivered yet.
              </p>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEmojiOpen(false);
                messaging.sendMessage();
              }}
              className="relative shrink-0 flex items-center gap-2.5 border-t border-black/10 bg-white p-4 max-md:px-[clamp(12px,5.3vw,23px)] max-md:pb-[calc(16px+env(safe-area-inset-bottom))] max-md:gap-2 dark:border-white/10 dark:bg-[#0b0f1a]"
            >
              {emojiOpen && (
                <div className="absolute bottom-20 left-4 z-30 shadow-2xl">
                  <EmojiPicker
                    onEmojiClick={(data: EmojiClickData) =>
                      messaging.setMessageDraft((d) => `${d}${data.emoji}`)
                    }
                    height={340}
                    width={300}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => setEmojiOpen((o) => !o)}
                aria-label="Toggle emoji picker"
                className="inline-flex h-10 w-10 max-md:order-3 max-md:w-7 max-md:border-0! shrink-0 items-center justify-center rounded-full border border-black/10 text-slate-600 transition hover:border-[#5f03ff] hover:text-[#5f03ff] dark:border-white/15 dark:text-slate-300 cursor-pointer"
              >
                <Smile className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setUploadingMedia(true);
                  try {
                    const { publicUrl } = await uploadFileToS3(file);
                    messaging.setMessageDraft((d) => `${d ? `${d} ` : ''}${publicUrl}`);
                    toast.success('Media attached');
                  } catch {
                    messaging.setMessageDraft((d) => `${d ? `${d} ` : ''}[${file.name}]`);
                    toast.success(`Attached ${file.name}`);
                  } finally {
                    setUploadingMedia(false);
                  }
                }}
              />
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach media"
                className="inline-flex h-10 w-10 max-md:order-1 max-md:h-11 max-md:w-11 max-md:bg-[#ececec] max-md:text-black max-md:dark:bg-[#1e293b] max-md:dark:text-slate-100 shrink-0 items-center justify-center rounded-full border border-black/10 text-slate-600 transition hover:border-[#5f03ff] hover:text-[#5f03ff] disabled:opacity-50 dark:border-white/15 dark:text-slate-300 cursor-pointer"
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={handleToggleVoiceNote}
                aria-label={recordingVoice ? 'Stop voice note' : 'Record voice note'}
                className={`inline-flex h-10 w-10 max-md:order-4 max-md:h-9 max-md:w-9 max-md:border-0 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-50 cursor-pointer ${
                  recordingVoice
                    ? 'border-[#e11d48] bg-[#e11d48] text-white animate-pulse'
                    : 'border-black/10 text-slate-600 hover:border-[#5f03ff] hover:text-[#5f03ff] dark:border-white/15 dark:text-slate-300'
                }`}
              >
                {recordingVoice ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                type="text"
                value={messaging.messageDraft}
                onChange={(e) => messaging.setMessageDraft(e.target.value)}
                placeholder="Type message"
                className="min-w-0 flex-1 bg-transparent text-sm max-md:order-2 max-md:text-[16px] outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="inline-flex h-10 w-10 max-md:order-5 max-md:h-[51px] max-md:w-[49px] shrink-0 items-center justify-center rounded-xl bg-[#5f03ff] text-white hover:bg-[#4900cc] cursor-pointer"
              >
                <Send className="h-4 w-4 max-md:h-[22px] max-md:w-[22px]" />
              </button>
            </form>
          </>
        )}
      </section>

      {newChatOpen && (
        <div
          onClick={() => setNewChatOpen(false)}
          className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[400px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[24px] bg-white p-5 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-black dark:text-white">New Message</h3>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                aria-label="Close new message"
                className="rounded-full p-1 text-slate-500 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="mb-3 flex h-10 items-center gap-2 rounded-xl border border-black/10 bg-[#f7f7fa] px-3 dark:border-white/15 dark:bg-[#141226]">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={newChatQuery}
                onChange={(e) => setNewChatQuery(e.target.value)}
                placeholder="Search contacts..."
                className="w-full bg-transparent text-xs outline-none dark:text-white"
              />
            </label>
            <div className="max-h-[280px] space-y-1.5 overflow-y-auto pr-1">
              {suggestedContacts
                .filter(
                  (c) =>
                    !newChatQuery.trim() ||
                    c.name.toLowerCase().includes(newChatQuery.trim().toLowerCase()) ||
                    (c.handle || '').toLowerCase().includes(newChatQuery.trim().toLowerCase())
                )
                .map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => {
                      messaging.openChatWithUser({
                        id: contact.id,
                        name: contact.name,
                        avatar: contact.avatar,
                      });
                      setNewChatQuery('');
                      setNewChatOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <img
                      src={contact.avatar || defaultAvatar}
                      alt={contact.name}
                      className="h-9 w-9 rounded-full object-cover bg-[#f2eefd]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-black dark:text-white">
                        {contact.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {contact.handle || 'Tap to message'}
                      </p>
                    </div>
                  </button>
                ))}
              {suggestedContacts.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  Follow creators to start a new conversation.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
