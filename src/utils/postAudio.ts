/**
 * @module utils/postAudio.ts
 * Reads the music attached to a post, short or story.
 */
import type { PostAudio } from '@/types';
import { pick, type ApiRecord } from './apiShapes';
import { resolveMediaUrl } from './mediaUrl';

export function toPostAudio(raw: ApiRecord): PostAudio | undefined {
  const track = (raw.audio_track ?? raw.audioTrack) as ApiRecord | null | undefined;
  const title = pick(track ?? undefined, 'title');
  if (!track || !title) return undefined;
  return {
    title,
    artist: pick(track, 'artist'),
    url: resolveMediaUrl(pick(track, 'audio_url', 'url')),
    start: Number(pick(track, 'startSeconds', 'start')) || 0,
    end: Number(pick(track, 'endSeconds', 'end')) || 0,
  };
}
