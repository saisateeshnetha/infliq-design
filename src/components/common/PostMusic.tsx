/**
 * @module components/common/PostMusic.tsx
 * Name of the music on a post, with a button that plays the part the author picked.
 */
import { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import type { PostAudio } from '@/types';

/** Only one post plays at a time. */
let playingNow: HTMLAudioElement | null = null;

const LOOKS = {
  chip: 'gap-2 rounded-full px-3 py-1.5 text-xs font-semibold bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#c4b5fd]',
  onMedia: 'gap-2 rounded-full px-3 py-1.5 text-xs font-semibold bg-black/50 text-white backdrop-blur-sm',
  line: 'gap-1.5 text-[12px] leading-[16px] text-black/70 dark:text-slate-300',
};

interface PostMusicProps {
  audio: PostAudio;
  onMedia?: boolean;
  /** Small line of text, as under the author's name in the feed. */
  line?: boolean;
}

export function PostMusic({ audio, onMedia = false, line = false }: PostMusicProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const { url, start, end } = audio;

  useEffect(() => {
    const el = audioRef.current;
    return () => el?.pause();
  }, [url]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    if (playingNow !== el) playingNow?.pause();
    playingNow = el;
    if (el.currentTime < start || (end > start && el.currentTime >= end)) el.currentTime = start;
    el.play().catch(() => setFailed(true));
  };

  const label = [audio.title, audio.artist].filter(Boolean).join(' · ');
  return (
    <div
      className={`inline-flex max-w-full items-center ${LOOKS[line ? 'line' : onMedia ? 'onMedia' : 'chip']}`}
    >
      {url && !failed ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          aria-label={playing ? `Pause ${audio.title}` : `Play ${audio.title}`}
          className="shrink-0 cursor-pointer"
        >
          {playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </button>
      ) : (
        <Music className="h-3.5 w-3.5 shrink-0" />
      )}
      <span className="truncate">{label}</span>
      {url && (
        <audio
          ref={audioRef}
          src={url}
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.currentTime < start) e.currentTarget.currentTime = start;
          }}
          onTimeUpdate={(e) => {
            if (end > start && e.currentTarget.currentTime >= end) e.currentTarget.pause();
          }}
        />
      )}
    </div>
  );
}
