/**
 * @module services/mediaService.ts
 * Client-side media transcoding, cropping, and thumbnail extraction service.
 */
import Hls from 'hls.js';

export function attachHlsStream(
  video: HTMLVideoElement,
  src: string,
  fallbackSrc?: string
): () => void {
  if (Hls.isSupported() && src.endsWith('.m3u8')) {
    const hls = new Hls({ enableWorker: true });
    let fellBack = false;
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal && !fellBack && fallbackSrc) {
        fellBack = true;
        hls.destroy();
        video.src = fallbackSrc;
        void video.play().catch(() => undefined);
      }
    });
    hls.loadSource(src);
    hls.attachMedia(video);
    return () => hls.destroy();
  }
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = src;
  } else if (fallbackSrc) {
    video.src = fallbackSrc;
  }
  return () => {};
}

export async function initVideoJsPlayer(el: HTMLElement): Promise<() => void> {
  const mod = await import('video.js');
  const videojs = mod.default as unknown as (
    target: HTMLElement,
    options: Record<string, unknown>
  ) => { dispose?: () => void };
  const player = videojs(el, { controls: true, fluid: true });
  return () => player.dispose?.();
}

export async function prepareFFmpegProcessor() {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const ffmpeg = new FFmpeg();
  return ffmpeg;
}

export function createMediaStreamRecorder(
  stream: MediaStream,
  onComplete: (blob: Blob, objectUrl: string) => void
): MediaRecorder {
  const chunks: BlobPart[] = [];
  const mimeType =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
    const url = URL.createObjectURL(blob);
    onComplete(blob, url);
  };
  return recorder;
}
