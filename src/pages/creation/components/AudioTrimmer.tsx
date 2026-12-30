/**
 * @module pages/creation/components/AudioTrimmer.tsx
 * Real waveform of the picked track with a movable trim window (wavesurfer.js).
 */
import { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin, { type Region } from 'wavesurfer.js/plugins/regions';
import type { AudioTrack } from '@/types';

const MIN_SECONDS = 1;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

type Status = 'loading' | 'ready' | 'error';

interface AudioTrimmerProps {
  track: AudioTrack | null;
  /** Stops the preview, for example while the share sheet is open. */
  paused: boolean;
  /** The part chosen earlier, for example in a draft. */
  initial?: { start: number; end: number } | null;
  onTrim: (start: number, end: number) => void;
}

export function AudioTrimmer({ track, paused, initial, onTrim }: AudioTrimmerProps) {
  const latest = useRef({ initial, onTrim });
  useEffect(() => {
    latest.current = { initial, onTrim };
  });
  const holderRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<WaveSurfer | null>(null);
  const regionRef = useRef<Region | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [playing, setPlaying] = useState(false);
  const [range, setRange] = useState({ start: 0, end: 0, total: 0 });
  const url = track?.audioUrl;

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder || !url) return;
    setStatus('loading');
    setPlaying(false);
    const regions = RegionsPlugin.create();
    const wave = WaveSurfer.create({
      container: holder,
      url,
      height: 74,
      barWidth: 3,
      barGap: 4,
      barRadius: 3,
      waveColor: '#d5bdfc',
      progressColor: '#5f03ff',
      cursorColor: '#5f03ff',
      normalize: true,
      plugins: [regions],
    });
    waveRef.current = wave;

    const show = (region: Region) => {
      setRange({ start: region.start, end: region.end, total: wave.getDuration() });
      latest.current.onTrim(region.start, region.end);
    };
    wave.on('ready', (total) => {
      const saved = latest.current.initial;
      const region = regions.addRegion({
        start: saved && saved.start < total ? saved.start : total * 0.24,
        end: saved && saved.start < total ? Math.min(saved.end, total) : total * 0.56,
        minLength: Math.min(MIN_SECONDS, total),
        color: 'rgba(95,3,255,0.14)',
        drag: true,
        resize: true,
      });
      regionRef.current = region;
      // The library's 6px edges are hard to grab, above all with a finger.
      region.element?.querySelectorAll<HTMLElement>('[part~="region-handle"]').forEach((edge) => {
        edge.style.width = '14px';
        edge.style.borderColor = '#5f03ff';
        edge.style.borderWidth = '3px';
      });
      region.on('update', () => show(region));
      region.on('update-end', () => {
        show(region);
        if (wave.isPlaying()) void wave.play(region.start, region.end);
      });
      show(region);
      setStatus('ready');
    });
    wave.on('error', () => setStatus('error'));
    wave.on('play', () => setPlaying(true));
    wave.on('pause', () => setPlaying(false));
    wave.on('finish', () => setPlaying(false));
    return () => {
      regionRef.current = null;
      waveRef.current = null;
      wave.destroy();
    };
  }, [url]);

  useEffect(() => {
    if (paused) waveRef.current?.pause();
  }, [paused]);

  const message = !track
    ? 'Pick a track to hear and trim it'
    : !url || status === 'error'
      ? 'This track can’t be played right now'
      : status === 'loading'
        ? 'Loading track…'
        : '';

  const toggle = () => {
    const wave = waveRef.current;
    const region = regionRef.current;
    if (!wave || !region) return;
    if (wave.isPlaying()) wave.pause();
    else wave.play(region.start, region.end).catch(() => setStatus('error'));
  };

  return (
    <div className="space-y-2">
      <div className="relative min-h-[74px]">
        <div ref={holderRef} className={message ? 'opacity-0' : ''} />
        {message && (
          <p
            role="status"
            className="absolute inset-0 flex items-center justify-center text-[12px] text-[#737373] dark:text-slate-400"
          >
            {message}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3 text-[11px] text-[#737373] dark:text-slate-400">
        <button
          type="button"
          disabled={Boolean(message)}
          onClick={toggle}
          className="rounded-full bg-[#f2eefd] px-3 py-1 font-semibold text-[#5f03ff] disabled:opacity-50 dark:bg-[#5f03ff]/25 dark:text-[#b794ff] cursor-pointer"
        >
          {playing ? 'Pause preview' : 'Play preview'}
        </button>
        {!message && (
          <span>
            {clock(range.start)} – {clock(range.end)} of {clock(range.total)}. Drag the edges to trim.
          </span>
        )}
      </div>
    </div>
  );
}
