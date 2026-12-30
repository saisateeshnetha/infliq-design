/**
 * @module pages/videos/components/ShortVideo.tsx
 * The video of one short. It loads while it is next in line and plays only while it is on screen.
 */
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { attachHlsStream } from '@/services/mediaService';

interface ShortVideoProps {
  streamUrl: string;
  fallbackUrl?: string;
  poster?: string;
  active: boolean;
  paused: boolean;
  muted: boolean;
  loop: boolean;
  onTap: () => void;
  onEnded: () => void;
  /** The browser refused to start the video with sound. */
  onSoundBlocked: () => void;
}

export function ShortVideo({
  streamUrl,
  fallbackUrl,
  poster,
  active,
  paused,
  muted,
  loop,
  onTap,
  onEnded,
  onSoundBlocked,
}: ShortVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const shouldPlay = active && !paused;
  const latest = useRef({ shouldPlay, muted, onSoundBlocked });
  useLayoutEffect(() => {
    latest.current = { shouldPlay, muted, onSoundBlocked };
  });

  const start = useCallback(() => {
    const el = ref.current;
    if (!el || !latest.current.shouldPlay) return;
    el.play().catch((error: unknown) => {
      const now = latest.current;
      if (now.shouldPlay && !now.muted && error instanceof DOMException && error.name === 'NotAllowedError') {
        now.onSoundBlocked();
      }
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (streamUrl.endsWith('.m3u8')) return attachHlsStream(el, streamUrl, fallbackUrl);
    el.src = streamUrl;
    return () => {
      // Stops the download of a video that has been scrolled far away.
      el.removeAttribute('src');
      el.load();
    };
  }, [fallbackUrl, streamUrl]);

  useEffect(() => {
    if (shouldPlay) start();
    else ref.current?.pause();
  }, [shouldPlay, muted, start, streamUrl]);

  useEffect(() => {
    const el = ref.current;
    if (!active && el && el.currentTime > 0) el.currentTime = 0;
  }, [active]);

  return (
    <video
      ref={ref}
      poster={poster}
      muted={muted}
      loop={loop}
      preload="auto"
      playsInline
      onCanPlay={start}
      onPlay={(e) => {
        if (!latest.current.shouldPlay) e.currentTarget.pause();
      }}
      onEnded={onEnded}
      onClick={onTap}
      className="h-full w-full cursor-pointer object-cover"
    />
  );
}
