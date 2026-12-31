/**
 * @module pages/creation/GoLiveView.tsx
 * Content creation and live streaming view component (GoLiveView).
 */
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";
import { X, Volume2, VolumeX, Heart, Video, VideoOff, RefreshCw, Share2, Circle, Square } from "lucide-react";
import defaultAvatar from "@/assets/default-avatar.svg";
import { FIGMA_ICONS } from "@/constants/media";
import { useAppSelector } from "@/store/hooks";
import type { useCreationController } from "@/hooks/controllers/useCreationController";
import { connectToLiveKitRoom, createLiveKitRoom } from "@/services/livekitService";
import { notifyComingSoon } from "@/utils/comingSoon";
import { createMediaStreamRecorder } from "@/services/mediaService";
import { getRealtimeSocket } from "@/services/realtimeChatService";
import { FigmaIcon } from "@/components/common/FigmaIcon";

const FIGMA_HEART_COLORS = [
  "#FF008C",
  "#FF0081",
  "#00FDFF",
  "#0600FF",
  "#E800FF",
  "#FF00F2",
  "#FF008C",
];

const FLOATING_HEARTS = [
  {
    right: 24,
    bottom: 92,
    size: 15,
    x: [0, -18, 22, -8],
    y: [0, -140, -320, -460],
    rotate: [-12, 14, -18],
    delay: 0,
    duration: 2.6,
    colorShift: 0,
  },
  {
    right: 38,
    bottom: 88,
    size: 18,
    x: [0, 24, -16, 12],
    y: [0, -120, -280, -420],
    rotate: [10, -16, 12],
    delay: 0.2,
    duration: 2.9,
    colorShift: 1,
  },
  {
    right: 16,
    bottom: 96,
    size: 14,
    x: [0, -28, 10, -20],
    y: [0, -150, -340, -490],
    rotate: [-20, 8, -14],
    delay: 0.45,
    duration: 2.5,
    colorShift: 2,
  },
  {
    right: 48,
    bottom: 90,
    size: 16,
    x: [0, 14, -26, 8],
    y: [0, -110, -250, -390],
    rotate: [16, -10, 18],
    delay: 0.7,
    duration: 3.1,
    colorShift: 3,
  },
  {
    right: 30,
    bottom: 86,
    size: 19,
    x: [0, -12, 28, -6],
    y: [0, -135, -300, -445],
    rotate: [-8, 20, -10],
    delay: 0.9,
    duration: 2.7,
    colorShift: 4,
  },
  {
    right: 20,
    bottom: 94,
    size: 13,
    x: [0, 20, -18, 14],
    y: [0, -160, -350, -510],
    rotate: [14, -18, 10],
    delay: 1.15,
    duration: 2.8,
    colorShift: 5,
  },
  {
    right: 42,
    bottom: 92,
    size: 17,
    x: [0, -24, 16, -14],
    y: [0, -125, -275, -415],
    rotate: [-16, 12, -20],
    delay: 1.35,
    duration: 3.0,
    colorShift: 0,
  },
  {
    right: 28,
    bottom: 84,
    size: 15,
    x: [0, 18, -22, 6],
    y: [0, -145, -315, -470],
    rotate: [8, -14, 16],
    delay: 1.6,
    duration: 2.6,
    colorShift: 1,
  },
  {
    right: 54,
    bottom: 90,
    size: 14,
    x: [0, -14, 24, -10],
    y: [0, -115, -260, -395],
    rotate: [-14, 18, -12],
    delay: 1.85,
    duration: 3.2,
    colorShift: 2,
  },
  {
    right: 18,
    bottom: 88,
    size: 16,
    x: [0, 26, -12, 18],
    y: [0, -130, -295, -455],
    rotate: [18, -12, 14],
    delay: 2.05,
    duration: 2.7,
    colorShift: 3,
  },
  {
    right: 36,
    bottom: 96,
    size: 18,
    x: [0, -20, 14, -16],
    y: [0, -155, -335, -485],
    rotate: [-10, 16, -16],
    delay: 2.25,
    duration: 2.9,
    colorShift: 4,
  },
  {
    right: 46,
    bottom: 86,
    size: 14,
    x: [0, 12, -24, 10],
    y: [0, -120, -270, -410],
    rotate: [12, -20, 8],
    delay: 2.45,
    duration: 3.1,
    colorShift: 5,
  },
  {
    right: 22,
    bottom: 90,
    size: 16,
    x: [0, -16, 20, -12],
    y: [0, -140, -310, -465],
    rotate: [-18, 10, -14],
    delay: 0.35,
    duration: 3.3,
    colorShift: 2,
  },
  {
    right: 34,
    bottom: 92,
    size: 15,
    x: [0, 22, -14, 16],
    y: [0, -130, -290, -440],
    rotate: [14, -16, 12],
    delay: 1.0,
    duration: 2.8,
    colorShift: 4,
  },
  {
    right: 50,
    bottom: 88,
    size: 13,
    x: [0, -22, 18, -8],
    y: [0, -110, -245, -380],
    rotate: [-12, 14, -18],
    delay: 1.5,
    duration: 3.0,
    colorShift: 1,
  },
];

interface GoLiveViewProps {
  creation: ReturnType<typeof useCreationController>;
  onClose: () => void;
}

const LIVE_TOPICS = [
  "Design discussion",
  "Live Q&A",
  "Behind the scenes",
  "Music & chill",
  "Tech talk",
];

export function GoLiveView({ creation, onClose }: GoLiveViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [burstCount, setBurstCount] = useState(0);
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [topicIdx, setTopicIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const room = createLiveKitRoom();
    getRealtimeSocket();
    void connectToLiveKitRoom(room, {
      audio: !creation.isMuted,
      video: cameraEnabled,
    }).then((connected) => {
      if (!connected) {
        notifyComingSoon("Multi-viewer live streaming");
      }
    });
    let active = true;
    let stream: MediaStream | null = null;
    if (cameraEnabled && typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode }, audio: true })
        .then((mediaStream) => {
          if (!active) {
            mediaStream.getTracks().forEach((t) => t.stop());
            return;
          }
          stream = mediaStream;
          mediaStreamRef.current = mediaStream;
          mediaStream.getAudioTracks().forEach((t) => {
            t.enabled = !creation.isMuted;
          });
          setHasCameraStream(true);
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = mediaStream;
          }
        })
        .catch(() => setHasCameraStream(false));
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
      stream?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      void room.disconnect();
    };
  }, [cameraEnabled, creation.isMuted, facingMode, onClose]);

  useEffect(() => {
    mediaStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !creation.isMuted;
    });
  }, [creation.isMuted]);

  const handleToggleRecording = () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    const stream = mediaStreamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      toast.error("Enable camera/microphone to record stream");
      return;
    }
    const recorder = createMediaStreamRecorder(stream, (_blob, url) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = `infliq-live-${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Live recording saved");
    });
    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
    toast.success("Recording started");
  };

  const liveTimer = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(
    elapsedSec % 60
  ).padStart(2, "0")}`;

  return (
    <main className="relative flex min-h-dvh max-md:h-dvh max-md:overflow-hidden flex-col md:flex-row bg-black text-white">
      {/* Top Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-4 sm:px-6 sm:py-5 max-md:px-[23px] max-md:pt-7">
        <div className="pointer-events-auto flex min-w-0 items-center gap-3">
          <img
            src={authUser?.avatar || defaultAvatar}
            alt={authUser?.name || authUser?.username || "Host"}
            className="h-9 w-9 shrink-0 rounded-full sm:h-10 sm:w-10 max-md:h-11 max-md:w-11 border border-white/25 object-cover bg-white"
          />
          <span className="truncate text-[15px] font-semibold text-white max-md:text-[18px] max-md:font-medium">
            {authUser?.name || authUser?.username || "INFLIQ Live"}
          </span>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-2.5 max-md:gap-5">
          <div className="md:contents max-md:absolute max-md:top-[88px] max-md:right-[27px] max-md:flex max-md:flex-col max-md:gap-3">
          <button
            type="button"
            onClick={handleToggleRecording}
            aria-label={isRecording ? "Stop recording" : "Record stream"}
            title={isRecording ? "Stop recording" : "Record stream (MediaRecorder)"}
            className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white transition cursor-pointer ${
              isRecording ? "bg-[#ff0379] animate-pulse" : "bg-white/15 hover:bg-white/25"
            }`}
          >
            {isRecording ? <Square className="h-4 w-4 fill-white" /> : <Circle className="h-4 w-4 text-[#ff0379] fill-[#ff0379]" />}
          </button>
          <button
            type="button"
            onClick={() => setCameraEnabled((c) => !c)}
            aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
          >
            {cameraEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setFacingMode((f) => (f === "user" ? "environment" : "user"))}
            aria-label="Flip camera"
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href);
              toast.success("Live stream link copied");
            }}
            aria-label="Share live stream"
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 md:order-1 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>
          </div>
          <button
            type="button"
            onClick={creation.toggleMute}
            aria-label={creation.isMuted ? "Unmute audio" : "Mute audio"}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 max-md:h-12 max-md:w-12 max-md:border max-md:border-white/20 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
          >
            {creation.isMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="End live stream"
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 max-md:h-12 max-md:w-12 max-md:border max-md:border-white/20 max-md:bg-white/15 md:order-2 items-center justify-center rounded-full bg-[#ff0379] text-white transition hover:bg-[#e1006b] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Host Broadcast Canvas */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black px-3 py-16 sm:px-6 max-md:absolute max-md:inset-0 max-md:p-0">
        <div className="relative h-full md:h-[min(84vh,calc(100dvh-128px))] w-full max-w-[780px] overflow-hidden md:rounded-[8px] bg-black">
          {hasCameraStream && cameraEnabled ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#110f24] px-6 max-md:pb-[34dvh] text-center">
              <img
                src={authUser?.avatar || defaultAvatar}
                alt={authUser?.name || authUser?.username || "Host"}
                className="h-24 w-24 rounded-full border-2 border-white/20 object-cover bg-white"
              />
              <p className="text-sm font-semibold text-white">
                {cameraEnabled ? "Camera preview unavailable" : "Camera is turned off"}
              </p>
            </div>
          )}
          <div className="absolute top-4 right-3 flex items-center gap-1.5 whitespace-nowrap sm:right-4 sm:gap-2 max-md:top-[96px] max-md:right-auto max-md:left-[23px] max-md:flex-row-reverse">
            <span className="rounded-full bg-[#5f03ff]/90 px-2 sm:px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              <span className="max-[379px]:hidden md:max-lg:hidden">Preview · </span>Coming Soon
            </span>
            <span className="rounded-[10px] bg-black/65 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-xs">
              {liveTimer}
            </span>
            <span className="animate-pulse rounded-[10px] bg-[#ff0379] px-4 py-1 text-[13px] font-bold tracking-wider text-white shadow-md max-md:rounded-full max-md:text-[16px] max-md:font-semibold max-md:tracking-normal">
              LIVE
            </span>
          </div>
        </div>
      </div>

      {/* Right Live Chat Column */}
      <aside className="relative max-md:z-10 max-md:mt-auto flex h-[58dvh] max-h-[560px] md:h-dvh md:max-h-none w-full md:w-[clamp(380px,35.5vw,612px)] md:pl-[clamp(20px,5.5vw,96px)] shrink-0 flex-col justify-between md:border-l border-dashed border-white/10 bg-[#050507] max-md:bg-transparent max-md:bg-linear-to-t max-md:from-black/85 max-md:via-black/45 max-md:to-transparent px-6 pt-6 md:pt-20 pb-6 max-md:pb-0">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setTopicIdx((i) => (i + 1) % LIVE_TOPICS.length)}
            title="Switch live topic"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff2c55] px-3.5 py-1 text-[12px] font-semibold text-white transition hover:opacity-90 max-md:text-[14px] max-md:font-normal max-md:[&>span]:text-[#ffe600] cursor-pointer"
          >
            <span>★</span> {LIVE_TOPICS[topicIdx]}
          </button>
          {burstCount > 0 && (
            <span className="text-[11.5px] font-semibold text-white/70">
              ♥ {burstCount}
            </span>
          )}
        </div>

        {/* Scrolling Chat Messages with soft bottom fade matching go_live.png */}
        <div
          className="relative my-4 flex-1 space-y-2.5 overflow-y-auto pr-8"
          style={{
            WebkitMaskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 68%, rgba(0,0,0,0.22) 100%)",
            maskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 68%, rgba(0,0,0,0.22) 100%)",
          }}
        >
          {creation.liveMessages.length === 0 ? (
            <p className="text-[12.5px] text-white/50">
              No live messages yet. Say hello to start the chat!
            </p>
          ) : (
            creation.liveMessages.map((m) => (
              <p key={m.id} className="text-[12.5px] leading-relaxed max-md:text-[15px]">
                <span className="font-bold text-white">{m.user}:</span>{" "}
                <span className="text-white/80">{m.text}</span>
              </p>
            ))
          )}
        </div>

        {/* Floating multicolor hearts matching Figma 3:55942 Go Live motion */}
        <div key={burstCount} className="pointer-events-none">
          {FLOATING_HEARTS.map((h, i) => {
            const palette = [
              ...FIGMA_HEART_COLORS.slice(h.colorShift),
              ...FIGMA_HEART_COLORS.slice(0, h.colorShift + 1),
            ];
            return (
              <motion.div
                key={i}
                style={{
                  right: h.right,
                  bottom: h.bottom,
                  transformOrigin: "50% 50%",
                }}
                initial={{
                  opacity: 0,
                  scale: 0.25,
                  x: 0,
                  y: 0,
                  color: palette[0],
                }}
                animate={
                  shouldReduceMotion
                    ? {
                        opacity: 0.85,
                        scale: 0.9,
                        y: -i * 28,
                        color: palette[0],
                      }
                    : {
                        opacity: [0, 0.9, 1, 0.8, 0],
                        scale: [0.25, 0.95, 1, 0.75, 0.2],
                        x: h.x,
                        y: h.y,
                        rotate: h.rotate,
                        color: palette,
                      }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.01 }
                    : {
                        duration: h.duration,
                        delay: h.delay,
                        repeat: Infinity,
                        ease: "linear",
                      }
                }
                className="absolute"
              >
                <Heart
                  style={{
                    width: h.size,
                    height: h.size,
                    fill: "currentColor",
                  }}
                  aria-hidden="true"
                />
              </motion.div>
            );
          })}
        </div>

        {/* Tall Translucent Composer matching go_live.png */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            creation.sendLiveMessage();
          }}
          className="relative z-10 flex h-[96px] flex-col justify-between rounded-[18px] bg-[#212126]/85 p-4 backdrop-blur-md max-md:-mx-6 max-md:h-[calc(92px+env(safe-area-inset-bottom))] max-md:shrink-0 max-md:flex-row max-md:items-center max-md:rounded-none max-md:bg-white/25 max-md:px-[30px] max-md:pb-[calc(16px+env(safe-area-inset-bottom))]"
        >
          <input
            type="text"
            value={creation.liveInput}
            onChange={(e) => creation.setLiveInput(e.target.value)}
            placeholder="Type message"
            className="w-full min-w-0 bg-transparent text-[13px] text-white outline-none placeholder:text-white/60 max-md:text-[16px] max-md:placeholder:text-white"
          />
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setBurstCount((c) => c + 1)}
              aria-label="Send finger heart reaction"
              className="text-white transition hover:scale-110 cursor-pointer"
            >
              <FigmaIcon
                src={FIGMA_ICONS.fingerLoveLive}
                mode="mask"
                className="h-[24px] w-[18px] text-white max-md:h-[30px] max-md:w-[23px]"
              />
            </button>
          </div>
        </form>
      </aside>
    </main>
  );
}
