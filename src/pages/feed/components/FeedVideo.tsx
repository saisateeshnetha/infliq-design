/**
 * @module pages/feed/components/FeedVideo.tsx
 * Feed video in its own shape. Plays silently while it is on screen: tap pauses, double tap likes, one sound button.
 */
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { attachHlsStream } from '@/services/mediaService';
import { useAppSelector } from '@/store/hooks';
import type { PostAudio } from '@/types';
import { feedFrameRatio, feedPlayback, type PostVideo } from '@/utils/feedVideo';

const DOUBLE_TAP_MS = 220;
const MOSTLY_VISIBLE = 0.6;

interface FeedVideoProps {
  video: PostVideo;
  /** Music the author put on the post; it plays with the video. */
  audio?: PostAudio;
  onDoubleTapLike: () => void;
}

export function FeedVideo({ video, audio, onDoubleTapLike }: FeedVideoProps) {
  const id = useId();
  const autoplay = useAppSelector((s) => s.profile.toggles.autoplayVideos !== false);
  const { soundOn, playingId } = useSyncExternalStore(feedPlayback.subscribe, feedPlayback.get);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const musicRef = useRef<HTMLAudioElement>(null);
  const tapTimer = useRef<number | null>(null);
  const [ratio, setRatio] = useState(4 / 5);
  /** What the viewer asked for on this video; null follows the autoplay setting. */
  const [wanted, setWanted] = useState<boolean | null>(null);

  const onScreen = playingId === id;
  const shouldPlay = onScreen && (wanted ?? autoplay);
  const { src, fallback, poster } = video;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        feedPlayback.setInView(id, entry.intersectionRatio >= MOSTLY_VISIBLE);
        if (!entry.isIntersecting) setWanted(null);
      },
      { threshold: [0, MOSTLY_VISIBLE] }
    );
    observer.observe(box);
    return () => {
      observer.disconnect();
      feedPlayback.setInView(id, false);
      if (tapTimer.current) window.clearTimeout(tapTimer.current);
    };
  }, [id]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (src.endsWith('.m3u8')) return attachHlsStream(el, src, fallback);
    el.src = src;
  }, [src, fallback]);

  const play = useCallback(() => {
    videoRef.current?.play().catch((error: unknown) => {
      // Browsers may refuse to start with sound; go on silently.
      if (error instanceof DOMException && error.name === 'NotAllowedError' && feedPlayback.get().soundOn) {
        feedPlayback.setSound(false);
      }
    });
  }, []);

  useEffect(() => {
    if (shouldPlay) play();
    else videoRef.current?.pause();
  }, [shouldPlay, soundOn, play]);

  const musicUrl = audio?.url;
  const musicStart = audio?.start ?? 0;
  const musicEnd = audio?.end ?? 0;
  useEffect(() => {
    const el = musicRef.current;
    if (!el) return;
    if (!shouldPlay || !soundOn) {
      el.pause();
      return;
    }
    if (el.currentTime < musicStart) el.currentTime = musicStart;
    el.play().catch(() => undefined);
    return () => el.pause();
  }, [shouldPlay, soundOn, musicUrl, musicStart]);

  const restartMusic = (el: HTMLAudioElement) => {
    el.currentTime = musicStart;
    el.play().catch(() => undefined);
  };

  const tap = () => {
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = null;
      onDoubleTapLike();
      return;
    }
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = null;
      setWanted(!shouldPlay);
    }, DOUBLE_TAP_MS);
  };

  return (
    <div
      ref={boxRef}
      style={{ '--frame': ratio } as CSSProperties}
      className="relative aspect-(--frame) w-full overflow-hidden bg-black sm:aspect-[max(var(--frame),0.917)] sm:rounded-[21px]"
    >
      <video
        ref={videoRef}
        poster={poster}
        muted={!soundOn}
        loop
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => setRatio(feedFrameRatio(e.currentTarget.videoWidth, e.currentTarget.videoHeight))}
        className="h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={tap}
        aria-label={shouldPlay ? 'Pause video' : 'Play video'}
        className="absolute inset-0 flex items-center justify-center cursor-pointer"
      >
        {!shouldPlay && (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/45 text-white">
            <Play className="ml-1 h-7 w-7 fill-current" />
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => feedPlayback.setSound(!soundOn)}
        aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        className="absolute right-3 bottom-3 inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#262626]/80 text-white cursor-pointer"
      >
        {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
      </button>
      {musicUrl && (
        <audio
          ref={musicRef}
          src={musicUrl}
          preload="none"
          onTimeUpdate={(e) => {
            if (musicEnd > musicStart && e.currentTarget.currentTime >= musicEnd) restartMusic(e.currentTarget);
          }}
          onEnded={(e) => restartMusic(e.currentTarget)}
        />
      )}
    </div>
  );
}
