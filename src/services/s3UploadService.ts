/**
 * @module services/s3UploadService.ts
 * Presigned URL media upload service aligned with /api/media/presign and /api/media/{mediaId}/complete.
 */
import axios from 'axios';
import { API_ENDPOINTS } from '@/services/api/endpoints';
import { httpClient } from '@/lib/httpClient';

export interface PresignedUploadResponse {
  success?: boolean;
  mediaId?: string;
  uploadUrl: string;
  publicUrl?: string;
  cdnUrl?: string;
  key?: string;
}

export async function requestS3PresignedUpload(
  kind: 'image' | 'video',
  mimeType: string,
  sizeBytes: number
): Promise<PresignedUploadResponse> {
  const { data } = await httpClient.post<PresignedUploadResponse>(
    API_ENDPOINTS.MEDIA.PRESIGN,
    { kind, mimeType, sizeBytes }
  );
  return data;
}

export async function completeMediaUpload(mediaId: string): Promise<{
  success?: boolean;
  mediaId?: string;
  status?: string;
  url?: string;
}> {
  const { data } = await httpClient.post(API_ENDPOINTS.MEDIA.COMPLETE(mediaId));
  return data;
}

export async function uploadFileToS3(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ mediaId?: string; key?: string; publicUrl: string }> {
  const kind: 'image' | 'video' = file.type.startsWith('video/') ? 'video' : 'image';
  const presigned = await requestS3PresignedUpload(
    kind,
    file.type || (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
    file.size || 1024
  );

  await axios.put(presigned.uploadUrl, file, {
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
    },
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });

  if (presigned.mediaId) {
    await completeMediaUpload(presigned.mediaId);
  }

  return {
    mediaId: presigned.mediaId,
    key: presigned.key,
    publicUrl: presigned.cdnUrl || presigned.publicUrl || presigned.uploadUrl.split('?')[0],
  };
}

const MULTIPART_THRESHOLD_BYTES = 50 * 1024 * 1024;
const DEFAULT_PART_BYTES = 10 * 1024 * 1024;

/**
 * Uploads a video in parts so long files survive slow connections. Aborts the server-side
 * upload when any part fails.
 */
export async function uploadLongVideo(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<string> {
  if (file.size < MULTIPART_THRESHOLD_BYTES) {
    const { mediaId } = await uploadFileToS3(file, onProgress);
    if (!mediaId) throw new Error('Upload did not return a media id');
    return mediaId;
  }

  const { data: init } = await httpClient.post<{ mediaId: string; partSizeBytes?: number }>(
    API_ENDPOINTS.MEDIA.MULTIPART_INIT,
    { mimeType: file.type || 'video/mp4', sizeBytes: file.size, partSizeBytes: DEFAULT_PART_BYTES },
    { signal }
  );
  const { mediaId } = init;
  const partSize = init.partSizeBytes || DEFAULT_PART_BYTES;
  const partCount = Math.ceil(file.size / partSize);
  const parts: Array<{ partNumber: number; eTag: string }> = [];

  try {
    for (let partNumber = 1; partNumber <= partCount; partNumber += 1) {
      const start = (partNumber - 1) * partSize;
      const { data } = await httpClient.post<{ uploadUrl?: string; url?: string }>(
        API_ENDPOINTS.MEDIA.MULTIPART_PART_URL(mediaId),
        { partNumber },
        { signal }
      );
      const url = data.uploadUrl || data.url;
      if (!url) throw new Error(`No upload URL for part ${partNumber}`);
      const res = await axios.put(url, file.slice(start, start + partSize), {
        signal,
        onUploadProgress: (evt) =>
          onProgress?.(Math.min(99, Math.round(((start + evt.loaded) * 100) / file.size))),
      });
      const eTag = res.headers.etag as string | undefined;
      if (!eTag) throw new Error('Storage did not expose the ETag header');
      parts.push({ partNumber, eTag });
    }
    await httpClient.post(API_ENDPOINTS.MEDIA.MULTIPART_COMPLETE(mediaId), { parts });
    onProgress?.(100);
    return mediaId;
  } catch (error) {
    await httpClient.post(API_ENDPOINTS.MEDIA.MULTIPART_ABORT(mediaId)).catch(() => undefined);
    throw error;
  }
}
